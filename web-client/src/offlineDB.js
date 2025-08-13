import Dexie from 'dexie';

// Create / open IndexedDB database for storing offline records
export const offlineDB = new Dexie('OfflineRecords');

// Schema - "unsynced" table to store records that need to be sent to server
offlineDB.version(1).stores({
  // ++id = auto-increment primary key
  unsynced: '++id,operator,machine,quantity,timestamp'
});
