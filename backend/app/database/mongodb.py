import os
import re
import socket
from urllib.parse import urlparse
from typing import Dict, Any, List, Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from bson import ObjectId

# --- IN-MEMORY ASYNC MOCK DATABASE FALLBACK SYSTEM ---
class MockCursor:
    def __init__(self, data: List[Dict[str, Any]]):
        self.data = data
        self._skip = 0
        self._limit = None

    def skip(self, n: int) -> 'MockCursor':
        self._skip = n
        return self

    def limit(self, n: int) -> 'MockCursor':
        self._limit = n
        return self

    def sort(self, *args, **kwargs) -> 'MockCursor':
        try:
            if args and isinstance(args[0], list):
                sort_field = args[0][0][0]
                reverse = args[0][0][1] == -1
            else:
                sort_field = args[0]
                reverse = kwargs.get("direction", 1) == -1
                
            self.data.sort(key=lambda x: x.get(sort_field) or "", reverse=reverse)
        except Exception:
            pass
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        res = self.data[self._skip:]
        if self._limit is not None:
            res = res[:self._limit]
        return res

class MockCollection:
    def __init__(self, name: str):
        self.name = name
        self.docs: Dict[str, Dict[str, Any]] = {}

    def _matches(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for qk, qv in query.items():
            if qk == "_id":
                if str(doc.get("_id")) != str(qv):
                    return False
            elif qk == "$or":
                any_match = False
                for sub_q in qv:
                    if self._matches(doc, sub_q):
                        any_match = True
                        break
                if not any_match:
                    return False
            else:
                if isinstance(qv, dict):
                    val = doc.get(qk)
                    for op, op_val in qv.items():
                        if op == "$regex":
                            pattern = op_val
                            options = qv.get("$options", "")
                            flags = re.IGNORECASE if "i" in options else 0
                            if not val or not re.search(pattern, str(val), flags):
                                return False
                        elif op == "$lte":
                            if val is None or val > op_val:
                                return False
                        elif op == "$gte":
                            if val is None or val < op_val:
                                return False
                else:
                    if str(doc.get(qk)) != str(qv):
                        return False
        return True

    async def find_one(self, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        for doc in self.docs.values():
            if self._matches(doc, query):
                return dict(doc)
        return None

    async def insert_one(self, doc: Dict[str, Any]) -> Any:
        if "_id" not in doc:
            doc["_id"] = ObjectId()
        doc_copy = dict(doc)
        self.docs[str(doc_copy["_id"])] = doc_copy
        
        class InsertResult:
            inserted_id = doc_copy["_id"]
        return InsertResult()

    async def update_one(self, filter_query: Dict[str, Any], update_payload: Dict[str, Any]) -> Any:
        updated_count = 0
        for doc in self.docs.values():
            if self._matches(doc, filter_query):
                set_data = update_payload.get("$set", {})
                doc.update(set_data)
                
                push_data = update_payload.get("$push", {})
                for k, v in push_data.items():
                    if k not in doc:
                        doc[k] = []
                    doc[k].append(v)
                updated_count += 1
                
        class UpdateResult:
            modified_count = updated_count
        return UpdateResult()

    async def delete_one(self, filter_query: Dict[str, Any]) -> Any:
        to_delete = None
        for k, doc in self.docs.items():
            if self._matches(doc, filter_query):
                to_delete = k
                break
        if to_delete:
            del self.docs[to_delete]
            class DeleteResult:
                deleted_count = 1
            return DeleteResult()
            
        class DeleteResult:
            deleted_count = 0
        return DeleteResult()

    def find(self, query: Optional[Dict[str, Any]] = None) -> MockCursor:
        query = query or {}
        matches = []
        for doc in self.docs.values():
            if self._matches(doc, query):
                matches.append(dict(doc))
        return MockCursor(matches)

    async def count_documents(self, query: Dict[str, Any]) -> int:
        count = 0
        for doc in self.docs.values():
            if self._matches(doc, query):
                count += 1
        return count

    async def create_index(self, *args, **kwargs) -> str:
        return "mock_index"

    async def drop(self) -> None:
        self.docs.clear()

class MockDatabase:
    def __init__(self):
        self.collections: Dict[str, MockCollection] = {}

    def __getattr__(self, name: str) -> MockCollection:
        if name not in self.collections:
            self.collections[name] = MockCollection(name)
        return self.collections[name]

    def __getitem__(self, name: str) -> MockCollection:
        return self.__getattr__(name)

    async def drop_database(self, *args, **kwargs) -> None:
        self.collections.clear()

# --- DATABASE MANAGER LOADER ---
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "mediassist_ai")

class MongoDBManager:
    def __init__(self):
        self.client: AsyncIOMotorClient = None
        self.db: Any = None
        self.is_mocked = False

    def is_server_listening(self) -> bool:
        """
        Runs a quick TCP connection query to verify if the target host port is listening.
        """
        try:
            if "+srv" in MONGODB_URI:
                # SRV records indicate cloud connections (Atlas), assume online if internet is reachable
                return True
            
            parsed = urlparse(MONGODB_URI)
            host = parsed.hostname or "localhost"
            port = parsed.port or 27017
            
            s = socket.create_connection((host, port), timeout=1.0)
            s.close()
            return True
        except Exception:
            return False

    def connect(self):
        """
        Connects to standard MongoDB server or switches to Mock Database fallback.
        """
        if self.db is not None:
            return

        # Pre-screen server status using raw socket connect
        if not self.is_server_listening():
            print("[MONGODB] Database server port is not listening.")
            self._use_mock()
            return

        try:
            print(f"[MONGODB] Connecting to instance at: {MONGODB_URI.split('@')[-1]}...")
            self.client = AsyncIOMotorClient(
                MONGODB_URI,
                uuidRepresentation="standard",
                serverSelectionTimeoutMS=2000
            )
            self.db = self.client[DATABASE_NAME]
            self.is_mocked = False
        except Exception as e:
            print(f"[MONGODB WARNING] Client launch failed: {e}")
            self._use_mock()

    def _use_mock(self):
        print("[MONGODB FALLBACK] Switching database context to Async In-Memory Mock database.")
        self.client = None
        self.db = MockDatabase()
        self.is_mocked = True

    def close(self):
        if self.client:
            self.client.close()
            self.client = None
        self.db = None
        print("[MONGODB] Connection context closed.")

    async def create_indexes(self):
        """
        Configures MongoDB indices.
        """
        if self.db is None:
            self.connect()

        if self.is_mocked:
            print("[MONGODB] Bypassing indexing on Mock database.")
            return

        try:
            print("[MONGODB] Creating collection indexes...")
            await self.db.users.create_index("email", unique=True)
            await self.db.users.create_index("username", unique=True)
            await self.db.medicines.create_index("user_id")
            await self.db.medicines.create_index("name")
            await self.db.reminder_logs.create_index("user_id")
            await self.db.reminder_logs.create_index("scheduled_date")
            await self.db.conversations.create_index("conversation_id")
            await self.db.conversations.create_index("user_id")
            await self.db.notification_logs.create_index("user_id")
            print("[MONGODB OK] Indexes creation complete.")
        except Exception as e:
            print(f"[MONGODB WARNING] Index setup failed: {e}. Switching to mock.")
            self._use_mock()

db_manager = MongoDBManager()
