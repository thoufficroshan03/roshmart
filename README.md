# RoshMart: how to run

Backend (MySQL must be running, database roshmart_db):

    cd backend
    venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py runserver

Frontend:

    cd frontend
    npm install
    npm run dev

Before going live set: SECRET_KEY, DEBUG=False, ALLOWED_HOSTS, CORS_ORIGINS, DB_PASSWORD, VITE_API_URL.
With DEBUG=False, serve /media/ from your web server.
