"""Input validation helpers for BookLoop API requests."""

import math
import re
from typing import Dict, Tuple

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
ISBN_REGEX = re.compile(r"^[0-9Xx\s-]{10,20}$")

BOOK_CONDITIONS = ("Mint", "Like New", "Good", "Fair")
EXCHANGE_TYPES = ("Sell", "Exchange", "Free")
REQUEST_TYPES = ("Simple", "Exchange")
BOOK_CATEGORIES = (
    "Computer Science",
    "Engineering",
    "Business",
    "Sciences",
    "Humanities",
    "Exam Prep",
    "Mathematics",
    "Other",
)


def _match_canonical(value: str, choices: Tuple[str, ...]) -> str:
    """Return canonical option matching value case-insensitively, or empty string."""
    lowered = value.strip().lower()
    for choice in choices:
        if choice.lower() == lowered:
            return choice
    return ""


def validate_register_payload(data: dict) -> Tuple[dict, Dict[str, str]]:
    """Validate and normalize registration input fields."""
    errors: Dict[str, str] = {}

    if not isinstance(data, dict):
        return {}, {"body": "Request body must be a valid JSON object."}

    raw_name = data.get("full_name", "")
    full_name = raw_name.strip() if isinstance(raw_name, str) else ""
    if not full_name:
        errors["full_name"] = "Full name is required."
    elif len(full_name) < 2 or len(full_name) > 80:
        errors["full_name"] = "Full name must be between 2 and 80 characters."

    raw_email = data.get("email", "")
    email = raw_email.strip().lower() if isinstance(raw_email, str) else ""
    if not email:
        errors["email"] = "Email address is required."
    elif len(email) > 254 or not EMAIL_REGEX.match(email):
        errors["email"] = "Please provide a valid email address."

    raw_university = data.get("university", "")
    if raw_university is None:
        university = ""
    elif isinstance(raw_university, str):
        university = raw_university.strip()
    else:
        university = ""
        errors["university"] = "University must be a text value."

    if len(university) > 120:
        errors["university"] = "University name must be 120 characters or fewer."

    password = data.get("password", "")
    if not isinstance(password, str) or not password:
        errors["password"] = "Password is required."
    elif len(password) < 8 or len(password) > 128:
        errors["password"] = "Password must be between 8 and 128 characters."
    elif not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        errors["password"] = (
            "Password must contain at least one letter and one number."
        )

    cleaned = {
        "full_name": full_name,
        "email": email,
        "university": university,
        "password": password,
    }
    return cleaned, errors


def validate_login_payload(data: dict) -> Tuple[dict, Dict[str, str]]:
    """Validate and normalize login input fields."""
    errors: Dict[str, str] = {}

    if not isinstance(data, dict):
        return {}, {"body": "Request body must be a valid JSON object."}

    raw_email = data.get("email", "")
    email = raw_email.strip().lower() if isinstance(raw_email, str) else ""
    if not email:
        errors["email"] = "Email address is required."
    elif len(email) > 254 or not EMAIL_REGEX.match(email):
        errors["email"] = "Please provide a valid email address."

    password = data.get("password", "")
    if not isinstance(password, str) or not password:
        errors["password"] = "Password is required."

    cleaned = {
        "email": email,
        "password": password,
    }
    return cleaned, errors


def validate_book_payload(data: dict) -> Tuple[dict, Dict[str, str]]:
    """Validate and normalize create/update book listing input fields."""
    errors: Dict[str, str] = {}

    if not isinstance(data, dict):
        return {}, {"body": "Request body must be a valid JSON object."}

    raw_title = data.get("title", "")
    title = raw_title.strip() if isinstance(raw_title, str) else ""
    if not title:
        errors["title"] = "Book title is required."
    elif len(title) < 2 or len(title) > 160:
        errors["title"] = "Book title must be between 2 and 160 characters."

    raw_author = data.get("author", "")
    author = raw_author.strip() if isinstance(raw_author, str) else ""
    if not author:
        errors["author"] = "Author name is required."
    elif len(author) < 2 or len(author) > 120:
        errors["author"] = "Author name must be between 2 and 120 characters."

    raw_isbn = data.get("isbn", "")
    if raw_isbn is None:
        isbn = ""
    elif isinstance(raw_isbn, str):
        isbn = raw_isbn.strip()
    else:
        isbn = ""
        errors["isbn"] = "ISBN must be a text value."

    if isbn:
        digits_only = re.sub(r"[-\s]", "", isbn)
        if not ISBN_REGEX.match(isbn) or len(digits_only) not in (10, 13):
            errors["isbn"] = "ISBN must be a valid 10- or 13-character ISBN."

    raw_category = data.get("category", data.get("subject", ""))
    category = raw_category.strip() if isinstance(raw_category, str) else ""
    if not category:
        errors["category"] = "Subject / category is required."
    elif len(category) < 2 or len(category) > 60:
        errors["category"] = "Category must be between 2 and 60 characters."
    else:
        canonical_category = _match_canonical(category, BOOK_CATEGORIES)
        if canonical_category:
            category = canonical_category

    raw_course = data.get("course_code", "")
    course_code = raw_course.strip().upper() if isinstance(raw_course, str) else ""
    if not course_code:
        errors["course_code"] = "Course code is required."
    elif len(course_code) < 2 or len(course_code) > 24:
        errors["course_code"] = "Course code must be between 2 and 24 characters."

    raw_description = data.get("description", "")
    description = raw_description.strip() if isinstance(raw_description, str) else ""
    if not description:
        errors["description"] = "Description is required."
    elif len(description) < 10 or len(description) > 1500:
        errors["description"] = "Description must be between 10 and 1500 characters."

    raw_condition = data.get("condition", "")
    condition_input = raw_condition.strip() if isinstance(raw_condition, str) else ""
    condition = _match_canonical(condition_input, BOOK_CONDITIONS)
    if not condition:
        errors["condition"] = (
            f"Condition must be one of: {', '.join(BOOK_CONDITIONS)}."
        )

    raw_exchange = data.get("exchange_type", "")
    exchange_input = raw_exchange.strip() if isinstance(raw_exchange, str) else ""
    exchange_type = _match_canonical(exchange_input, EXCHANGE_TYPES)
    if not exchange_type:
        errors["exchange_type"] = (
            f"Exchange type must be one of: {', '.join(EXCHANGE_TYPES)}."
        )

    raw_price = data.get("price")
    price = None
    if exchange_type == "Sell":
        if raw_price is None or raw_price == "" or isinstance(raw_price, bool):
            errors["price"] = "Price is required when listing a book for sale."
        else:
            try:
                parsed_price = float(raw_price)
                if (
                    not math.isfinite(parsed_price)
                    or parsed_price <= 0
                    or parsed_price > 10000
                ):
                    errors["price"] = "Price must be between $0.01 and $10,000."
                else:
                    price = round(parsed_price, 2)
            except (TypeError, ValueError):
                errors["price"] = "Price must be a valid number."
    elif raw_price not in (None, "", 0, 0.0):
        # Allow 0 for Free/Exchange; reject positive/non-finite/bool prices.
        if isinstance(raw_price, bool):
            errors["price"] = "Price must be a valid number."
        else:
            try:
                parsed_price = float(raw_price)
                if not math.isfinite(parsed_price) or parsed_price < 0:
                    errors["price"] = "Price must be a valid non-negative number."
                elif exchange_type == "Free" and parsed_price > 0:
                    errors["price"] = "Free listings cannot have a price above 0."
                elif exchange_type == "Exchange" and parsed_price > 0:
                    errors["price"] = "Exchange listings should not set a sale price."
            except (TypeError, ValueError):
                errors["price"] = "Price must be a valid number."

    raw_campus = data.get("campus", data.get("location", ""))
    campus = raw_campus.strip() if isinstance(raw_campus, str) else ""
    if not campus:
        errors["campus"] = "Campus / meetup location is required."
    elif len(campus) < 2 or len(campus) > 120:
        errors["campus"] = "Campus location must be between 2 and 120 characters."

    cleaned = {
        "title": title,
        "author": author,
        "isbn": isbn,
        "category": category,
        "course_code": course_code,
        "description": description,
        "condition": condition,
        "exchange_type": exchange_type,
        "price": price,
        "campus": campus,
    }
    return cleaned, errors


def validate_request_payload(data: dict) -> Tuple[dict, Dict[str, str]]:
    """Validate and normalize create exchange-request input fields."""
    errors: Dict[str, str] = {}

    if not isinstance(data, dict):
        return {}, {"body": "Request body must be a valid JSON object."}

    raw_requested_book_id = data.get("requested_book_id", "")
    requested_book_id = (
        raw_requested_book_id.strip()
        if isinstance(raw_requested_book_id, str)
        else ""
    )
    if not requested_book_id:
        errors["requested_book_id"] = "Requested book ID is required."

    raw_type = data.get("request_type", "")
    type_input = raw_type.strip() if isinstance(raw_type, str) else ""
    if not type_input:
        request_type = "Exchange" if data.get("offered_book_id") else "Simple"
    else:
        request_type = _match_canonical(type_input, REQUEST_TYPES)
        if not request_type:
            errors["request_type"] = (
                f"Request type must be one of: {', '.join(REQUEST_TYPES)}."
            )

    raw_offered_id = data.get("offered_book_id")
    if raw_offered_id is None:
        offered_book_id = ""
    elif isinstance(raw_offered_id, str):
        offered_book_id = raw_offered_id.strip()
    else:
        offered_book_id = ""
        errors["offered_book_id"] = "Offered book ID must be a text value."

    if request_type == "Exchange" and not offered_book_id:
        errors["offered_book_id"] = (
            "Please select one of your available books to offer in exchange."
        )
    elif request_type == "Simple" and offered_book_id:
        errors["offered_book_id"] = (
            "Simple requests cannot include an offered book."
        )

    raw_message = data.get("message", "")
    if raw_message is None:
        message = ""
    elif isinstance(raw_message, str):
        message = raw_message.strip()
    else:
        message = ""
        errors["message"] = "Message must be a text value."

    if len(message) > 500:
        errors["message"] = "Message must be 500 characters or fewer."

    cleaned = {
        "requested_book_id": requested_book_id,
        "request_type": request_type,
        "offered_book_id": offered_book_id or None,
        "message": message,
    }
    return cleaned, errors
