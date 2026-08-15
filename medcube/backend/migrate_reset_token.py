"""One-off migration: add reset_token columns to the users table."""
from app.database import engine
from sqlalchemy import text


def run():
    with engine.connect() as conn:
        # Check if columns already exist
        result = conn.execute(text("SHOW COLUMNS FROM users LIKE 'reset_token'"))
        if result.fetchone() is None:
            conn.execute(text("ALTER TABLE users ADD COLUMN reset_token VARCHAR(128) NULL"))
            print("Added reset_token column.")
        else:
            print("reset_token column already exists.")

        result = conn.execute(text("SHOW COLUMNS FROM users LIKE 'reset_token_expiry'"))
        if result.fetchone() is None:
            conn.execute(text("ALTER TABLE users ADD COLUMN reset_token_expiry DATETIME NULL"))
            print("Added reset_token_expiry column.")
        else:
            print("reset_token_expiry column already exists.")

        conn.commit()
    print("Migration complete.")


if __name__ == "__main__":
    run()
