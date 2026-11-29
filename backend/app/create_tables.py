
from app.database import Base, engine
from app import models

def create_tables():
    try:
        Base.metadata.create_all(bind=engine)

        print("================================")
        print("DATABASE TABLES CREATED!")
        print("================================")

        print("1. users")
        print("2. conversations")
        print("3. participants")
        print("4. messages")

    except Exception as error:
        print("TABLE CREATION FAILED!")
        print(error)
        raise


if __name__ == "__main__":
    create_tables()
