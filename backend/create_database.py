import psycopg2
from psycopg2 import sql
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# Connection parameters
db_params = {
    'user': 'postgres',
    'password': 'rashvi001',
    'host': 'localhost',
    'port': '5432'
}

try:
    # Connect to PostgreSQL server (not to a specific database)
    print("Connecting to PostgreSQL server...")
    conn = psycopg2.connect(**db_params)
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    
    # Check if database exists
    cursor.execute("SELECT 1 FROM pg_catalog.pg_database WHERE datname = 'student_portal_db'")
    exists = cursor.fetchone()
    
    if exists:
        print("Database 'student_portal_db' already exists!")
    else:
        # Create database
        print("Creating database 'student_portal_db'...")
        cursor.execute(sql.SQL("CREATE DATABASE {}").format(
            sql.Identifier('student_portal_db')
        ))
        print("✓ Database 'student_portal_db' created successfully!")
    
    cursor.close()
    conn.close()
    print("\n✓ PostgreSQL database setup complete!")
    
except psycopg2.Error as e:
    print(f"✗ Error: {e}")
    print("\nPossible issues:")
    print("1. PostgreSQL server is not running")
    print("2. Incorrect password")
    print("3. PostgreSQL is not installed correctly")
except Exception as e:
    print(f"✗ Unexpected error: {e}")
