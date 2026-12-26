#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input

# Load catalog data once when connecting a brand-new empty MySQL database
python manage.py shell -c "
from django.core.management import call_command
from store.models import Product

if Product.objects.count() == 0:
    print('Empty MySQL database detected - loading data.json...')
    call_command('loaddata', 'data.json')
    print('Seed complete:', Product.objects.count(), 'products loaded.')
else:
    print(f'MySQL already has {Product.objects.count()} products - skipping seed.')
"
