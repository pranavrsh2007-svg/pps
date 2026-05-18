"""
Library Management System - Flask Backend
=========================================
This is the Python backend for the Library Management System.
It uses Flask to serve the frontend and provides REST API endpoints
for all library operations (Add, View, Issue, Return, Delete books).

Data is stored in-memory using Python dictionaries for simplicity
(ideal for a college project demonstration).

Run: python app.py
Then open: http://127.0.0.1:5000
"""

from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# ============================================================
# In-Memory Database (Python Dictionary)
# In a real project, this would be replaced with SQLite/MySQL
# ============================================================
books_db = [
    {
        "id": "B001",
        "name": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "quantity": 5,
        "available": 5,
        "issued": 0
    },
    {
        "id": "B002",
        "name": "To Kill a Mockingbird",
        "author": "Harper Lee",
        "quantity": 3,
        "available": 2,
        "issued": 1
    },
    {
        "id": "B003",
        "name": "1984",
        "author": "George Orwell",
        "quantity": 7,
        "available": 7,
        "issued": 0
    },
    {
        "id": "B004",
        "name": "Pride and Prejudice",
        "author": "Jane Austen",
        "quantity": 4,
        "available": 3,
        "issued": 1
    },
    {
        "id": "B005",
        "name": "The Catcher in the Rye",
        "author": "J.D. Salinger",
        "quantity": 6,
        "available": 6,
        "issued": 0
    },
]

# Track issued books with student information
issued_records = [
    {"book_id": "B002", "student_name": "Alice Johnson", "book_name": "To Kill a Mockingbird"},
    {"book_id": "B004", "student_name": "Bob Smith", "book_name": "Pride and Prejudice"},
]


# ============================================================
# Helper Functions
# ============================================================
def find_book(book_id):
    """Find a book by its ID in the database."""
    for book in books_db:
        if book["id"].upper() == book_id.upper():
            return book
    return None


def get_stats():
    """Calculate and return library statistics."""
    total = sum(b["quantity"] for b in books_db)
    issued = sum(b["issued"] for b in books_db)
    available = sum(b["available"] for b in books_db)
    returned = total - issued  # Conceptual: total minus currently issued
    return {
        "total_books": total,
        "issued_books": issued,
        "available_books": available,
        "total_titles": len(books_db)
    }


# ============================================================
# Routes
# ============================================================

@app.route("/")
def index():
    """Serve the main Single Page Application."""
    return render_template("index.html")


@app.route("/api/stats", methods=["GET"])
def get_dashboard_stats():
    """API endpoint to get dashboard statistics."""
    return jsonify(get_stats())


@app.route("/api/books", methods=["GET"])
def get_books():
    """API endpoint to get all books."""
    query = request.args.get("q", "").lower()
    if query:
        results = [
            b for b in books_db
            if query in b["name"].lower() or query in b["id"].lower() or query in b["author"].lower()
        ]
        return jsonify(results)
    return jsonify(books_db)


@app.route("/api/books/add", methods=["POST"])
def add_book():
    """API endpoint to add a new book."""
    data = request.get_json()
    book_id = data.get("id", "").strip().upper()
    name = data.get("name", "").strip()
    author = data.get("author", "").strip()
    quantity = int(data.get("quantity", 1))

    # Validation
    if not book_id or not name or not author:
        return jsonify({"success": False, "message": "All fields are required!"}), 400

    if find_book(book_id):
        return jsonify({"success": False, "message": f"Book with ID '{book_id}' already exists!"}), 400

    new_book = {
        "id": book_id,
        "name": name,
        "author": author,
        "quantity": quantity,
        "available": quantity,
        "issued": 0
    }
    books_db.append(new_book)
    return jsonify({"success": True, "message": f"Book '{name}' added successfully!", "book": new_book})


@app.route("/api/books/issue", methods=["POST"])
def issue_book():
    """API endpoint to issue a book to a student."""
    data = request.get_json()
    book_id = data.get("book_id", "").strip().upper()
    student_name = data.get("student_name", "").strip()

    if not book_id or not student_name:
        return jsonify({"success": False, "message": "Book ID and Student Name are required!"}), 400

    book = find_book(book_id)
    if not book:
        return jsonify({"success": False, "message": f"Book with ID '{book_id}' not found!"}), 404

    if book["available"] <= 0:
        return jsonify({"success": False, "message": f"No copies of '{book['name']}' are available!"}), 400

    # Update the book record
    book["available"] -= 1
    book["issued"] += 1

    # Record the transaction
    issued_records.append({
        "book_id": book_id,
        "student_name": student_name,
        "book_name": book["name"]
    })

    return jsonify({
        "success": True,
        "message": f"'{book['name']}' issued to {student_name} successfully!",
        "book": book
    })


@app.route("/api/books/return", methods=["POST"])
def return_book():
    """API endpoint to return a book."""
    data = request.get_json()
    book_id = data.get("book_id", "").strip().upper()

    if not book_id:
        return jsonify({"success": False, "message": "Book ID is required!"}), 400

    book = find_book(book_id)
    if not book:
        return jsonify({"success": False, "message": f"Book with ID '{book_id}' not found!"}), 404

    if book["issued"] <= 0:
        return jsonify({"success": False, "message": f"No issued copies of '{book['name']}' to return!"}), 400

    # Update the book record
    book["available"] += 1
    book["issued"] -= 1

    # Remove from issued records (remove first occurrence)
    for i, record in enumerate(issued_records):
        if record["book_id"].upper() == book_id:
            issued_records.pop(i)
            break

    return jsonify({
        "success": True,
        "message": f"'{book['name']}' returned successfully!",
        "book": book
    })


@app.route("/api/books/delete/<book_id>", methods=["DELETE"])
def delete_book(book_id):
    """API endpoint to delete a book."""
    book_id = book_id.upper()
    book = find_book(book_id)

    if not book:
        return jsonify({"success": False, "message": f"Book with ID '{book_id}' not found!"}), 404

    if book["issued"] > 0:
        return jsonify({
            "success": False,
            "message": f"Cannot delete '{book['name']}' — {book['issued']} copies are currently issued!"
        }), 400

    books_db.remove(book)
    return jsonify({"success": True, "message": f"Book '{book['name']}' deleted successfully!"})


# ============================================================
# Run the Application
# ============================================================
if __name__ == "__main__":
    print("=" * 60)
    print("  Library Management System - Flask Backend")
    print("  Running at: http://127.0.0.1:5000")
    print("=" * 60)
    app.run(debug=True, host="0.0.0.0", port=5000)
