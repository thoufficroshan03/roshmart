from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from .models import Product, Restaurant, MenuItem


class StoreTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user('u', password='x')
        self.p = Product.objects.create(name='Phone', description='x', price=1000, stock=3)
        r = Restaurant.objects.create(name='R', location='L')
        self.m = MenuItem.objects.create(restaurant=r, name='Dosa', price=60)
        self.client.force_authenticate(self.user)

    def order(self, cart, **extra):
        return self.client.post('/api/orders/', {'address': 'Street 1', 'cart': cart, **extra}, format='json')

    def test_server_calculates_subtotal_delivery_gst_total_and_reduces_stock(self):
        res = self.order(
            [{'type': 'product', 'id': self.p.id, 'qty': 2}, {'type': 'menu', 'id': self.m.id, 'qty': 1}],
            total_price='1.00',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['subtotal'], '2060.00')
        self.assertEqual(res.data['delivery_charge'], '0.00')
        self.assertEqual(res.data['gst_amount'], '103.00')
        self.assertEqual(res.data['total_price'], '2163.00')
        self.assertEqual(res.data['payment_method'], 'Cash on Delivery Only')
        self.assertEqual(len(res.data['items']), 2)
        self.p.refresh_from_db()
        self.assertEqual(self.p.stock, 1)

    def test_delivery_charge_applied_under_499(self):
        res = self.order([{'type': 'menu', 'id': self.m.id, 'qty': 2}])
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['subtotal'], '120.00')
        self.assertEqual(res.data['delivery_charge'], '40.00')
        self.assertEqual(res.data['gst_amount'], '6.00')
        self.assertEqual(res.data['total_price'], '166.00')

    def test_cancel_order_restores_stock_and_feedback_saves(self):
        res = self.order([{'type': 'product', 'id': self.p.id, 'qty': 2}])
        oid = res.data['id']
        self.p.refresh_from_db()
        self.assertEqual(self.p.stock, 1)

        fb = self.client.post(f'/api/orders/{oid}/feedback/', {'rating': 5, 'comment': 'Super fast!'}, format='json')
        self.assertEqual(fb.status_code, 200)
        self.assertEqual(fb.data['feedback_rating'], 5)

        cancel = self.client.post(f'/api/orders/{oid}/cancel/')
        self.assertEqual(cancel.status_code, 200)
        self.assertEqual(cancel.data['status'], 'Cancelled')
        self.p.refresh_from_db()
        self.assertEqual(self.p.stock, 3)

        # Cancelling again is rejected
        self.assertEqual(self.client.post(f'/api/orders/{oid}/cancel/').status_code, 400)

    def test_product_reviews_profile_addresses_and_account_deletion(self):
        rv = self.client.post(
            f'/api/products/{self.p.id}/reviews/',
            {'rating': 5, 'title': 'Great', 'comment': 'Loved this phone'},
            format='json',
        )
        self.assertEqual(rv.status_code, 201)
        self.assertEqual(len(self.client.get(f'/api/products/{self.p.id}/reviews/').data), 1)

        addr = self.client.post(
            '/api/addresses/',
            {'label': 'Home', 'address_line': '12 Anna Salai', 'city': 'Chennai', 'pincode': '600002'},
            format='json',
        )
        self.assertEqual(addr.status_code, 201)
        self.assertTrue(addr.data['is_default'])

        prof = self.client.patch(
            '/api/profile/',
            {'first_name': 'Roshan', 'theme': 'dark', 'language': 'ta', 'phone': '9876543210'},
            format='json',
        )
        self.assertEqual(prof.status_code, 200)
        self.assertEqual(prof.data['theme'], 'dark')
        self.assertEqual(prof.data['language'], 'ta')

        self.assertEqual(self.client.delete('/api/profile/').status_code, 200)
        self.assertFalse(User.objects.filter(pk=self.user.pk).exists())

    def test_rejects_bad_orders_without_side_effects(self):
        for cart in ([], [{'type': 'product', 'id': self.p.id, 'qty': 9}], [{'type': 'menu', 'id': 999, 'qty': 1}], [{'type': 'menu', 'id': self.m.id, 'qty': -1}]):
            self.assertEqual(self.order(cart).status_code, 400)
        self.assertEqual(self.client.get('/api/orders/').data, [])

    def test_weak_password_rejected_and_login_works(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/register/', {'username': 'a', 'password': '123'}).status_code, 400)
        data = {'username': 'kumar', 'password': 'Str0ng-pass-77'}
        self.assertEqual(self.client.post('/api/register/', data).status_code, 201)
        self.assertIn('access', self.client.post('/api/login/', data).data)

    def test_orders_require_auth_and_are_isolated_per_user(self):
        self.assertEqual(self.order([{'type': 'menu', 'id': self.m.id, 'qty': 1}]).status_code, 201)
        other = User.objects.create_user('other', password='x')
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get('/api/orders/').data, [])
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/orders/').status_code, 401)
        self.assertEqual(self.order([{'type': 'menu', 'id': self.m.id, 'qty': 1}]).status_code, 401)

    def test_duplicate_cart_lines_enforce_stock_and_max_qty(self):
        res = self.order([
            {'type': 'product', 'id': self.p.id, 'qty': 2},
            {'type': 'product', 'id': self.p.id, 'qty': 2},
        ])
        self.assertEqual(res.status_code, 400)
        self.p.refresh_from_db()
        self.assertEqual(self.p.stock, 3)

        res = self.order([
            {'type': 'menu', 'id': self.m.id, 'qty': 30},
            {'type': 'menu', 'id': self.m.id, 'qty': 25},
        ])
        self.assertEqual(res.status_code, 400)

    def test_rejects_blank_address(self):
        res = self.client.post('/api/orders/', {'address': '   ', 'cart': [{'type': 'menu', 'id': self.m.id, 'qty': 1}]}, format='json')
        self.assertEqual(res.status_code, 400)
