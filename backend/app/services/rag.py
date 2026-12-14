import os
import json
import time
import re
from pathlib import Path
from typing import List, Dict, Any
from app.core.ai_config import ai_config
import traceback

class RAGService:
    def __init__(self):
        self.db = None
        self.embeddings = None
        self.is_initialized = False
        self._init_attempted = False
        self.index_registry_path = Path(ai_config.DATA_DIR) / "indexed_docs.json"

    def initialize_db(self):
        """
        Attempts to load Sentence Transformers embeddings and initialize the local ChromaDB database.
        """
        if self.is_initialized:
            return True
        if self._init_attempted:
            return False
        self._init_attempted = True
            
        try:
            from langchain_community.embeddings import HuggingFaceEmbeddings
            from langchain_community.vectorstores import Chroma
            
            print(f"[RAG] Initializing embeddings model: {ai_config.EMBEDDING_MODEL_NAME}...")
            self.embeddings = HuggingFaceEmbeddings(
                model_name=ai_config.EMBEDDING_MODEL_NAME,
                model_kwargs={'device': 'cpu'}
            )
            
            print(f"[RAG] Loading persistent ChromaDB from {ai_config.VECTOR_DB_DIR}...")
            self.db = Chroma(
                persist_directory=str(ai_config.VECTOR_DB_DIR),
                embedding_function=self.embeddings
            )
            self.is_initialized = True
            return True
        except Exception as e:
            print(f"[RAG WARNING] Failed to load native embeddings/ChromaDB: {e}.")
            print("[RAG] Falling back to lightweight keyword-based document parser.")
            self.is_initialized = False
            return False

    def _get_indexed_files(self) -> Dict[str, float]:
        """
        Returns a dictionary of already indexed file names and their modification times.
        """
        if self.index_registry_path.exists():
            try:
                return json.loads(self.index_registry_path.read_text(encoding="utf-8"))
            except Exception:
                pass
        return {}

    def _save_indexed_files(self, indexed: Dict[str, float]):
        """
        Saves the dictionary of indexed files.
        """
        try:
            self.index_registry_path.write_text(json.dumps(indexed, indent=2), encoding="utf-8")
        except Exception as e:
            print(f"[RAG WARNING] Failed to save index registry: {e}")

    async def ingest_documents(self) -> Dict[str, Any]:
        """
        Loads reference Markdown files (.md), parses headers/content, chunks,
        generates vector embeddings, and persists them.
        Only indexes new or modified Markdown files and skips duplicates.
        """
        start_time = time.time()
        try:
            doc_dir = Path(ai_config.DOCUMENTS_DIR)
            md_files = list(doc_dir.glob("*.md"))
            if not md_files:
                return {
                    "status": "warning",
                    "message": f"No Markdown files (.md) found in documents directory ({doc_dir}). Place reference Markdown files there.",
                    "chunks_count": 0,
                    "ingestion_time_ms": 0
                }

            # Initialize DB first to check if empty
            self.initialize_db()

            # Self-healing: if the DB is completely empty, ignore index registry and force re-indexing
            is_db_empty = True
            if self.is_initialized and self.db is not None:
                try:
                    is_db_empty = len(self.db.get()["ids"]) == 0
                except Exception:
                    pass
            else:
                cache_file = Path(ai_config.DATA_DIR) / "fallback_chunks.txt"
                if cache_file.exists():
                    try:
                        is_db_empty = len(json.loads(cache_file.read_text(encoding="utf-8"))) == 0
                    except Exception:
                        pass

            indexed_registry = {} if is_db_empty else self._get_indexed_files()
            
            files_to_index = []
            for md_path in md_files:
                filename = md_path.name
                mtime = md_path.stat().st_mtime
                # Duplicate check: skip if filename matches and modification time is unchanged
                if filename in indexed_registry and indexed_registry[filename] == mtime:
                    print(f"[RAG] Skipping unchanged/duplicate document: {filename}")
                    continue
                files_to_index.append((md_path, mtime))

            if not files_to_index:
                return {
                    "status": "success",
                    "message": "All Markdown documents are already indexed. No new ingestion required.",
                    "chunks_count": 0,
                    "ingestion_time_ms": int((time.time() - start_time) * 1000)
                }

            from langchain_text_splitters import MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter
            
            headers_to_split_on = [
                ("#", "heading_1"),
                ("##", "heading"),
                ("###", "subheading"),
            ]
            markdown_splitter = MarkdownHeaderTextSplitter(headers_to_split_on=headers_to_split_on, strip_headers=False)
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=150)
            
            all_chunks = []
            print(f"[RAG] Incremental Indexing: Parsing {len(files_to_index)} new/modified Markdown documents...")

            for md_path, mtime in files_to_index:
                try:
                    file_content = md_path.read_text(encoding="utf-8")
                    
                    # 1. Parse medicine name from content
                    medicine_name = "Unknown"
                    lines = file_content.split("\n")[:15]
                    for line in lines:
                        match = re.search(r'\*\*([^*]+)\*\*|# Medicine Name\s*\n\s*\*\*([^*]+)\*\*', line)
                        if match:
                            medicine_name = (match.group(1) or match.group(2) or "").strip()
                            break
                    if medicine_name == "Unknown" or not medicine_name:
                        # Fallback to cleaning filename
                        name_part = md_path.stem
                        name_part = re.sub(r'^\d+_', '', name_part)
                        medicine_name = name_part.strip()
                    
                    # 2. Split by Markdown headers to preserve section titles
                    sections = markdown_splitter.split_text(file_content)
                    
                    # 3. Further split with RecursiveCharacterTextSplitter and inject custom metadata
                    chunk_counter = 0
                    for sec in sections:
                        sub_chunks = text_splitter.split_documents([sec])
                        
                        # heading name
                        heading_title = sec.metadata.get("heading", sec.metadata.get("heading_1", "General"))
                        
                        for chunk in sub_chunks:
                            chunk.metadata["medicine_name"] = medicine_name
                            chunk.metadata["filename"] = md_path.name
                            chunk.metadata["heading"] = heading_title
                            chunk.metadata["chunk_number"] = chunk_counter
                            chunk.metadata["chunk_id"] = f"{md_path.name}-chunk-{chunk_counter}"
                            chunk_counter += 1
                            all_chunks.append(chunk)

                    # Track in registry
                    indexed_registry[md_path.name] = mtime
                except Exception as ex:
                    print(f"[RAG ERROR] Failed to parse Markdown {md_path.name}: {ex}")

            if not all_chunks:
                return {
                    "status": "warning",
                    "message": "No new text chunks parsed from the files to index.",
                    "chunks_count": 0,
                    "ingestion_time_ms": int((time.time() - start_time) * 1000)
                }

            # Embed and Persist
            embedding_start = time.time()
            
            if self.is_initialized and self.db is not None:
                print(f"[RAG] Generating embeddings & saving {len(all_chunks)} chunks to ChromaDB...")
                self.db.add_documents(all_chunks)
                self.db.persist()
                
                embedding_time_ms = int((time.time() - embedding_start) * 1000)
                print(f"[AI LOG] Embedding Time: {embedding_time_ms}ms | Chunks: {len(all_chunks)}")
                
                self._save_indexed_files(indexed_registry)
                return {
                    "status": "success",
                    "message": f"Successfully ingested {len(files_to_index)} Markdown files and indexed {len(all_chunks)} text chunks.",
                    "chunks_count": len(all_chunks),
                    "ingestion_time_ms": int((time.time() - start_time) * 1000)
                }
            else:
                # Fallback implementation
                self._fallback_store_chunks(all_chunks)
                self._save_indexed_files(indexed_registry)
                return {
                    "status": "success",
                    "message": f"[FALLBACK MODE] Ingested {len(files_to_index)} Markdown files and cached {len(all_chunks)} chunks in memory.",
                    "chunks_count": len(all_chunks),
                    "ingestion_time_ms": int((time.time() - start_time) * 1000)
                }
        except Exception as e:
            traceback.print_exc()
            return {
                "status": "error",
                "message": f"Ingestion pipeline failed: {e}",
                "chunks_count": 0,
                "ingestion_time_ms": int((time.time() - start_time) * 1000)
            }

    def _fallback_store_chunks(self, chunks):
        """
        Saves chunks in a text file cache when ChromaDB is unavailable.
        """
        cache_file = Path(ai_config.DATA_DIR) / "fallback_chunks.txt"
        serializable = []
        
        # Self-healing: if file is empty or missing, start fresh
        if cache_file.exists():
            try:
                serializable = json.loads(cache_file.read_text(encoding="utf-8"))
            except Exception:
                pass

        existing_ids = {c["chunk_id"] for c in serializable if "chunk_id" in c}
        for chunk in chunks:
            cid = chunk.metadata.get("chunk_id", f"chunk-{time.time()}")
            if cid in existing_ids:
                continue
            serializable.append({
                "content": chunk.page_content,
                "medicine_name": chunk.metadata.get("medicine_name", "Unknown"),
                "source": chunk.metadata.get("filename", "unknown"),
                "heading": chunk.metadata.get("heading", "General"),
                "chunk_number": chunk.metadata.get("chunk_number", 0),
                "chunk_id": cid
            })
            
        cache_file.write_text(json.dumps(serializable), encoding="utf-8")
        print(f"[RAG] Saved fallback chunks to cache file: {cache_file}")

    async def get_similarity_context(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """
        Finds matching text context for a user prompt, returning top 5 chunks with similarity scores.
        """
        start_time = time.time()
        self.initialize_db()
        context = []
        
        # 1. Native ChromaDB Retrieval
        if self.is_initialized and self.db is not None:
            try:
                results = self.db.similarity_search_with_score(query, k=limit)
                for doc, score in results:
                    # Filter out chunks with low similarity (L2 distance >= 1.15)
                    if float(score) >= 1.15:
                        continue
                    context.append({
                        "content": doc.page_content,
                        "source": doc.metadata.get("filename", "unknown"),
                        "heading": doc.metadata.get("heading", "General"),
                        "medicine_name": doc.metadata.get("medicine_name", "Unknown"),
                        "chunk_number": doc.metadata.get("chunk_number", 0),
                        "score": float(score)
                    })
                retrieval_time_ms = int((time.time() - start_time) * 1000)
                
                # Logging requirement
                print(f"[AI LOG] Retrieval Time: {retrieval_time_ms}ms")
                for c in context:
                    print(f"   - Doc: {c['source']} | Heading: {c['heading']} | Score: {c['score']:.4f}")
                return context
            except Exception as e:
                print(f"[RAG ERROR] Chroma search failed: {e}. Falling back to cached search.")

        # 2. Heuristics Keyword Fallback
        cache_file = Path(ai_config.DATA_DIR) / "fallback_chunks.txt"
        if cache_file.exists():
            try:
                chunks = json.loads(cache_file.read_text(encoding="utf-8"))
                stopwords = {
                    "what", "is", "are", "the", "for", "with", "how", "can", "take",
                    "about", "this", "that", "and", "or", "of", "in", "to", "on",
                    "it", "its", "my", "me", "you", "do", "does", "if", "while",
                    "taking", "used", "common", "tell", "not", "included", "indexed",
                    "documents", "explain", "purpose", "safe", "medication", "medicine"
                }
                tokens = re.findall(r'\b[a-z0-9]{2,}\b', query.lower())
                query_words = {w for w in tokens if w not in stopwords}
                if not query_words:
                    query_words = set(tokens)

                scored_chunks = []
                for chunk in chunks:
                    content_lower = chunk["content"].lower()
                    med_lower = chunk.get("medicine_name", "").lower()
                    heading_lower = chunk.get("heading", "").lower()
                    score = 0.0
                    for w in query_words:
                        if w in content_lower:
                            score += 1.0
                        if w in med_lower:
                            score += 2.0
                        if w in heading_lower:
                            score += 1.0
                    if score > 0:
                        scored_chunks.append((score, chunk))

                scored_chunks.sort(key=lambda x: x[0], reverse=True)
                for score, chunk in scored_chunks[:limit]:
                    if float(score) < 1.0:
                        continue
                    context.append({
                        "content": chunk["content"],
                        "source": chunk["source"],
                        "heading": chunk["heading"],
                        "medicine_name": chunk["medicine_name"],
                        "chunk_number": chunk["chunk_number"],
                        "score": float(score)
                    })
                retrieval_time_ms = int((time.time() - start_time) * 1000)
                print(f"[AI LOG] Retrieval Time (FALLBACK): {retrieval_time_ms}ms")
                return context
            except Exception as ex:
                print(f"[RAG FALLBACK ERROR] Failed parsing cache: {ex}")
                
        return []

    def get_status(self) -> Dict[str, Any]:
        """
        Returns indexing and RAG storage health statistics.
        """
        self.initialize_db()
        indexed_files = list(self._get_indexed_files().keys())
        
        db_type = "chromadb" if (self.is_initialized and self.db is not None) else "fallback_keyword"
        chunks_count = 0
        
        if db_type == "chromadb" and self.db is not None:
            try:
                chunks_count = len(self.db.get()["ids"])
            except Exception:
                pass
        else:
            cache_file = Path(ai_config.DATA_DIR) / "fallback_chunks.txt"
            if cache_file.exists():
                try:
                    chunks_count = len(json.loads(cache_file.read_text(encoding="utf-8")))
                except Exception:
                    pass

        return {
            "status": "healthy",
            "database_type": db_type,
            "documents_directory": str(ai_config.DOCUMENTS_DIR),
            "indexed_documents": indexed_files,
            "indexed_documents_count": len(indexed_files),
            "total_chunks_count": chunks_count
        }

rag_service = RAGService()
