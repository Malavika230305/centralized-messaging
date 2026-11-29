
from sqlalchemy import text
from app.database import engine

def test_database_connection():
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT current_database(), version()")
            )

            database, version = result.fetchone()

            print("PostgreSQL Connected Successfully!")
            print("Database:", database)
            print("Version:", version)

    except Exception as error:
        print("Connection Failed!")
        print(error)
        raise


if __name__ == "__main__":
    test_database_connection()
