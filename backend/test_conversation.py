import asyncio
from datetime import datetime
import app.core.config
from app.database.mongodb import db_manager
from app.repositories.conversation import conversation_repository

async def run_conversation_tests():
    print("[START] Running Conversation History Repository Tests...")
    
    # 1. Setup DB
    TEST_DATABASE_NAME = "mediassist_convo_test_db"
    db_manager.connect()
    if db_manager.client:
        db_manager.db = db_manager.client[TEST_DATABASE_NAME]
    db = db_manager.db
    
    # Purge old test records
    await db.conversations.drop()
    await db_manager.create_indexes()
    
    # 2. Test initial message save
    print("[TEST] Saving first message in conversation session...")
    conversation_id = "test-session-123"
    user_id = "mock-user-456"
    
    convo = await conversation_repository.save_message(
        db,
        conversation_id=conversation_id,
        user_id=user_id,
        message={"role": "user", "content": "Hello MediAssist AI!"}
    )
    
    assert convo["conversation_id"] == conversation_id
    assert convo["user_id"] == user_id
    assert len(convo["messages"]) == 1
    assert convo["messages"][0]["role"] == "user"
    assert convo["messages"][0]["content"] == "Hello MediAssist AI!"
    print("[OK] Initial conversation save passed.")
    
    # 3. Test appending a second message
    print("[TEST] Appending assistant reply to session...")
    convo = await conversation_repository.save_message(
        db,
        conversation_id=conversation_id,
        user_id=user_id,
        message={"role": "assistant", "content": "Hello! How can I help you today?"}
    )
    
    assert len(convo["messages"]) == 2
    assert convo["messages"][1]["role"] == "assistant"
    assert convo["messages"][1]["content"] == "Hello! How can I help you today?"
    print("[OK] Message append passed.")
    
    # 4. Test retrieval
    print("[TEST] Querying conversation by ID...")
    fetched = await conversation_repository.get_by_conversation_id(db, conversation_id)
    assert fetched is not None
    assert fetched["conversation_id"] == conversation_id
    assert len(fetched["messages"]) == 2
    print("[OK] Retrieve by conversation ID passed.")
    
    # 5. Test retrieve by user ID list
    print("[TEST] Listing user conversations...")
    conversations = await conversation_repository.get_by_user_id(db, user_id=user_id)
    assert len(conversations) == 1
    assert conversations[0]["conversation_id"] == conversation_id
    print("[OK] List by user ID passed.")
    
    # Clean up test database safely
    if db_manager.client:
        await db_manager.client.drop_database(TEST_DATABASE_NAME)
    else:
        await db.drop_database()
    db_manager.close()
    
    print("\n[SUCCESS] ALL CONVERSATION DATABASE TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_conversation_tests())
