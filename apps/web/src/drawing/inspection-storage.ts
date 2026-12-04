import { readInspectionProject, type InspectionProject } from "./inspection-project";

const databaseName = "qia-inspections";
const storeName = "projects";
const savedProject = "current";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Close other QIA tabs and try again."));
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      if (blocked) database.close();
      else resolve(database);
    };
  });
}

export async function saveInspection(project: InspectionProject): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, "readwrite", { durability: "strict" });
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error("The browser cancelled the write."));
      transaction.objectStore(storeName).put(project, savedProject);
    });
  } finally {
    database.close();
  }
}

export async function reopenInspection(): Promise<InspectionProject | undefined> {
  const database = await openDatabase();
  try {
    const value = await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction(storeName, "readonly");
      const request = transaction.objectStore(storeName).get(savedProject);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("The browser cancelled the read."));
    });
    return value === undefined ? undefined : readInspectionProject(value);
  } finally {
    database.close();
  }
}
