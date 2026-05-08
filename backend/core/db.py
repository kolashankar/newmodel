import os
from motor.motor_asyncio import AsyncIOMotorClient

_client: AsyncIOMotorClient | None = None
_db = None


async def init_db():
    global _client, _db
    _client = AsyncIOMotorClient(os.environ["MONGO_URL"])
    _db = _client[os.environ["DB_NAME"]]

    # Indexes
    await _db.users.create_index("email", unique=True)
    await _db.api_keys.create_index("key_hash", unique=True)
    await _db.api_keys.create_index("user_id")
    await _db.jobs.create_index([("user_id", 1), ("created_at", -1)])
    await _db.jobs.create_index("status")
    await _db.usage_counters.create_index([("user_id", 1), ("date", 1)])
    await _db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await _db.login_attempts.create_index("identifier")


async def close_db():
    global _client
    if _client is not None:
        _client.close()


def db():
    return _db
