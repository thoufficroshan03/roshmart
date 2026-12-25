from decimal import Decimal
from django.core.management.base import BaseCommand
from store.models import Product, Restaurant, MenuItem

IMG_MAP = {
    'Mobiles': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
    'Mobiles2': 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80',
    'Laptops': 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
    'Electronics': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    'Watch': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    'Earbuds': 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
    'Fashion': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    'Shirt': 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    'Jacket': 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80',
    'Bag': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    'Appliances': 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80',
    'Home & Kitchen': 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=800&q=80',
    'Flask': 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
    'Beauty': 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    'Cream': 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=800&q=80',
    'Sports': 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
    'Books': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
    'Grocery': 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
    'Camera': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
    'Speaker': 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
    'Sunglass': 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
}

# 36 Additional Products -> Total 54 Products
MORE_PRODUCTS = [
    ('Google Pixel 8a (128 GB)', 'Google', 'Mobiles', 42999, 52999, 4.6, 3840, 11, 'Top Deal', 'Mobiles',
     'Tensor G3 AI smartphone with 64MP Magic Editor camera, 7 years of updates & IP67 rating.',
     '8 GB RAM | 128 GB ROM\n6.1" 120Hz Actua OLED\n64MP OIS Dual Rear Camera\nGoogle Tensor G3 Processor\n4492 mAh Battery',
     'RAM: 8 GB\nStorage: 128 GB\nDisplay: 6.1 inch OLED 120Hz\nOS: Android 14\nIn The Box: Phone, USB-C Cable, Quick Switch'),
    ('Xiaomi Redmi Note 13 Pro 5G', 'Xiaomi', 'Mobiles', 23999, 28999, 4.4, 15200, 24, 'Bestseller', 'Mobiles2',
     '200MP OIS camera powerhouse with 1.5K 120Hz AMOLED display and 67W turbo charging.',
     '8 GB RAM | 256 GB ROM\n6.67" 1.5K AMOLED 120Hz\n200MP OIS Triple Camera\nSnapdragon 7s Gen 2\n5100 mAh | 67W Charger',
     'RAM: 8 GB\nStorage: 256 GB\nCamera: 200MP + 8MP + 2MP\nCharging: 67W Turbo\nWeight: 187 g'),
    ('Realme Narzo 70 Pro 5G', 'Realme', 'Mobiles', 18999, 24999, 4.3, 8920, 19, 'Hot Deal', 'Mobiles',
     'Sony IMX890 OIS flagship sensor, Horizon glass design, and Air Gestures in a slim chassis.',
     '8 GB RAM | 128 GB ROM\nSony IMX890 OIS Night Camera\n120Hz AMOLED Display\n67W SUPERVOOC Fast Charge',
     'RAM: 8 GB\nStorage: 128 GB\nProcessor: Dimensity 7050 5G\nBattery: 5000 mAh\nSIM: Dual 5G Nano'),
    ('Motorola Edge 50 Fusion', 'Motorola', 'Mobiles', 21999, 25999, 4.5, 5140, 9, 'Trending', 'Mobiles2',
     'Vegan leather curved 144Hz pOLED phone with IP68 underwater protection & clean Hello UI.',
     '8 GB RAM | 128 GB ROM\n6.7" 144Hz pOLED Curved\nIP68 Dust & Water Protection\n68W TurboPower Charge',
     'RAM: 8 GB\nStorage: 128 GB\nProtection: Gorilla Glass 5\nAudio: Dolby Atmos Stereo\nRating: IP68'),
    ('iQOO Neo 9 Pro 5G', 'iQOO', 'Mobiles', 34999, 39999, 4.6, 6230, 7, 'Top Deal', 'Mobiles',
     'Gaming beast powered by Snapdragon 8 Gen 2, dedicated Q1 chip, and 120W FlashCharge.',
     '8 GB RAM | 256 GB ROM\nSnapdragon 8 Gen 2 Flagship\n144Hz LTPO AMOLED\n120W Super FlashCharge',
     'Processor: Snapdragon 8 Gen 2\nDisplay: 6.78" 1.5K LTPO\nCamera: 50MP Sony IMX920\nBattery: 5160 mAh'),
    ('ASUS ROG Zephyrus G14', 'ASUS', 'Electronics', 129990, 159990, 4.8, 1280, 4, 'Top Deal', 'Laptops',
     'Ultra-portable OLED creator & gaming laptop with Ryzen 9 and RTX 4060 graphics.',
     '14" 3K 120Hz OLED Display\nAMD Ryzen 9 | RTX 4060 8GB\n16 GB LPDDR5X | 1 TB SSD\n1.5 kg CNC Aluminum Body',
     'Display: 14 inch 3K OLED\nGPU: NVIDIA RTX 4060\nRAM: 16 GB\nStorage: 1 TB NVMe SSD\nBattery: 73Wh'),
    ('HP Pavilion 15 (i5 13th Gen)', 'HP', 'Electronics', 56990, 68990, 4.4, 4870, 12, 'Bestseller', 'Laptops',
     'Sleek everyday productivity laptop with crisp FHD IPS screen, backlit keyboard & fast SSD.',
     'Intel Core i5 13th Gen\n16 GB RAM | 512 GB SSD\n15.6" FHD IPS Micro-Edge\nWindows 11 + MS Office',
     'Processor: Core i5-1335U\nRAM: 16 GB DDR4\nStorage: 512 GB PCIe SSD\nWeight: 1.74 kg\nAudio: B&O Dual Speakers'),
    ('Lenovo IdeaPad Slim 5', 'Lenovo', 'Electronics', 48990, 62990, 4.3, 3290, 14, 'Value Pick', 'Laptops',
     'Lightweight metal-body student & office laptop with Rapid Charge & Dolby Audio.',
     'AMD Ryzen 5 7530U\n16 GB RAM | 512 GB SSD\nFHD 1080p Privacy Webcam\nMilitary-Grade Durability',
     'Screen: 14 inch FHD IPS\nKeyboard: Backlit\nPorts: 2x USB-C, HDMI\nBattery: Up to 11 hrs'),
    ('JBL Flip 6 Bluetooth Speaker', 'JBL', 'Electronics', 9499, 13999, 4.7, 7820, 18, 'Bestseller', 'Speaker',
     'Loud bold JBL Original Pro Sound with booming bass, IP67 waterproof & 12-hour playtime.',
     '2-Way Speaker System\nIP67 Waterproof & Dustproof\n12 Hours Playtime\nPartyBoost Multi-Speaker',
     'Output: 30W RMS\nBluetooth: v5.1\nCharging: USB-C 2.5 hrs\nWeight: 550 g'),
    ('Marshall Emberton II Speaker', 'Marshall', 'Electronics', 14999, 19999, 4.8, 2110, 6, 'Trending', 'Speaker',
     'Iconic vintage amp styling with 360° True Stereophonic sound and 30+ hours playback.',
     '30+ Hours Portable Playtime\nIP67 Water & Dust Resistance\n360° Multi-Directional Audio\nIconic Classic Design',
     'Drivers: 2x 10W Full Range\nBluetooth: 5.1\nFast Charge: 20 min = 4 hrs\nWeight: 700 g'),
    ('Canon EOS R50 Mirrorless Camera', 'Canon', 'Electronics', 66990, 75990, 4.7, 940, 5, 'Top Deal', 'Camera',
     'Lightweight 24.2MP APS-C mirrorless vlogging camera with 4K30 uncropped video & Dual Pixel AF.',
     '24.2MP APS-C CMOS Sensor\n4K 30p Uncropped Video\nDual Pixel CMOS AF II\n15 fps Continuous Shooting',
     'Mount: Canon RF\nLens Included: 18-45mm STM\nScreen: Vari-Angle Touch LCD\nConnectivity: Wi-Fi & BT'),
    ('Apple AirPods Pro (2nd Gen)', 'Apple', 'Electronics', 20999, 24900, 4.8, 16500, 13, 'Bestseller', 'Earbuds',
     'Up to 2x more Active Noise Cancellation, Adaptive Audio, Spatial Audio & USB-C case.',
     'H2 Chip Powered ANC\nConversation Awareness\nUSB-C MagSafe Charging Case\nIP54 Sweat & Water Resistant',
     'Battery: 6 hrs (30 hrs w/ case)\nChip: Apple H2\nEar Tips: XS, S, M, L\nAudio: Personalized Spatial'),
    ('Samsung Galaxy Watch 6 (44mm)', 'Samsung', 'Electronics', 18999, 32999, 4.5, 3420, 8, 'Hot Deal', 'Watch',
     'Sapphire crystal Super AMOLED smartwatch with sleep coaching, ECG & body composition.',
     '44mm Sapphire Crystal Glass\nBody Composition & ECG\nGPS + Fast Wireless Charging\nWear OS by Google',
     'Display: 1.5" Super AMOLED\nResistance: 5ATM + IP68\nRAM: 2 GB | Storage: 16 GB\nSensors: BIA, HR, SpO2'),
    ('Fastrack Revoltt FS1 Pro', 'Fastrack', 'Electronics', 2499, 7995, 4.2, 22400, 30, 'Value Pick', 'Watch',
     '1.96" Super AMOLED arched display smartwatch with SingleSync BT calling & NitroFast charge.',
     '1.96" Super AMOLED Display\nSingleSync Bluetooth Calling\n110+ Sports Modes\n7-Day Battery Life',
     'Dial Shape: Curved Square\nWater Resistance: IP68\nStrap: Silicone\nWarranty: 1 Year'),
    ('Adidas Ultraboost Light Shoes', 'Adidas', 'Fashion', 11999, 18999, 4.7, 1680, 10, 'Trending', 'Fashion',
     '30% lighter BOOST cushioning for incredible energy return and sock-like Primeknit comfort.',
     'Light BOOST Midsole\nPrimeknit+ Breathable Upper\nContinental Rubber Outsole\nLinear Energy Push System',
     'Type: Road Running\nClosure: Lace-Up\nSole: Continental Grip\nFit: True to size'),
    ('Puma Velocity Nitro 3', 'Puma', 'Fashion', 6499, 10999, 4.5, 2930, 16, 'Top Deal', 'Fashion',
     'Versatile cushioned trainer built with Nitro foam & PUMAGRIP all-surface traction.',
     'NITRO Nitrogen-Infused Foam\nPUMAGRIP Rubber Outsole\nEngineered Mesh Upper\nReflective Heel Details',
     'Weight: 264 g\nHeel Drop: 10 mm\nActivity: Running & Gym\nSizes: UK 6 to 11'),
    ('Ray-Ban Aviator Classic', 'Ray-Ban', 'Fashion', 6990, 9590, 4.6, 5120, 14, 'Bestseller', 'Sunglass',
     'Timeless gold metal frame with UV400 green G-15 crystal lenses and iconic teardrop silhouette.',
     '100% UV400 Polarized Protection\nLightweight Metal Alloy Frame\nIconic Classic Green Lenses\nIncludes Leather Case & Cloth',
     'Lens Width: 58 mm\nBridge: 14 mm\nMaterial: Crystal Glass\nGender: Unisex'),
    ('Wildcraft 35L Laptop Backpack', 'Wildcraft', 'Fashion', 1499, 2999, 4.4, 18600, 32, 'Value Pick', 'Bag',
     'Water-repellent college & travel backpack with padded 16" laptop sleeve & ergonomic back.',
     '35L Large Multi-Compartment\nFits Up to 16" Laptop\nWater-Repellent Fabric\nSide Bottle Mesh Pockets',
     'Capacity: 35 Litres\nCompartments: 3 Main + Organiser\nMaterial: Ripstop Polyester\nWarranty: 5 Years'),
    ('Jack & Jones Casual Bomber Jacket', 'Jack & Jones', 'Fashion', 2299, 4499, 4.3, 1940, 15, 'New Arrival', 'Jacket',
     'Lightweight quilted everyday bomber jacket with ribbed collar, cuffs, and smooth zip closure.',
     'Regular Fit Everyday Style\nSoft Breathable Poly Lining\nTwo Zippered Side Pockets\nMachine Wash Cold',
     'Fabric: Polyester Shell\nSleeve: Full Sleeve\nPattern: Solid Matte\nSeason: All-Season'),
    ('U.S. Polo Assn. Oxford Shirt', 'U.S. Polo', 'Fashion', 1699, 2899, 4.4, 7320, 27, 'Bestseller', 'Shirt',
     'Classic woven oxford cotton casual shirt with signature embroidered logo & button-down collar.',
     '100% Soft Oxford Cotton\nTailored Regular Fit\nButton-Down Collar\nBreathable Weave',
     'Material: Pure Cotton\nCare: Machine Wash\nPattern: Solid Classic\nExchange: 7 Days'),
    ('Fossil Chronograph Men Watch', 'Fossil', 'Fashion', 7995, 13495, 4.6, 4810, 9, 'Top Deal', 'Watch',
     'Stainless steel brushed case paired with genuine leather strap and quartz chronograph dial.',
     'Genuine Brown Leather Strap\nChronograph Stopwatch Dial\n50m Water Resistance\n2 Years International Warranty',
     'Case Size: 44 mm\nMovement: Quartz\nGlass: Mineral Crystal\nClasp: Buckle'),
    ('LG 1.5 Ton 5-Star Split AC', 'LG', 'Appliances', 43990, 68990, 4.6, 8450, 5, 'Top Deal', 'Appliances',
     'AI Convertible 6-in-1 dual inverter split AC with Viraat cooling & HD anti-virus filter.',
     '1.5 Ton | 5 Star Energy\nAI Dual Inverter Compressor\n100% Copper Condenser\nCooling at 55°C Ambient',
     'Capacity: 1.5 Ton\nISEER: 5.2\nRefrigerant: R32 Eco\nWarranty: 10 Yr Compressor'),
    ('Samsung 253L Double Door Fridge', 'Samsung', 'Appliances', 25490, 34990, 4.5, 6720, 6, 'Bestseller', 'Appliances',
     'Digital inverter frost-free refrigerator with All-Around Cooling and Moist Fresh Zone.',
     '253L Frost-Free Capacity\nDigital Inverter (Low Noise)\nToughened Glass Shelves\nRuns on Home Inverter',
     'Capacity: 253 Litres\nStar Rating: 3 Star\nDefrost: Frost Free\nWarranty: 20 Yr Compressor'),
    ('Bajaj 20L Solo Microwave Oven', 'Bajaj', 'Appliances', 5499, 7990, 4.2, 5630, 14, 'Value Pick', 'Appliances',
     'Compact 20L microwave for quick reheating, defrosting & everyday Indian cooking.',
     '20L Family-Sized Cavity\n5 Power Levels & Timer\nJog Dial Mechanical Controls\nEasy-Clean Powder Coated Interior',
     'Capacity: 20 Litres\nPower: 800W\nType: Solo\nWarranty: 1 Year'),
    ('Dyson V8 Absolute Vacuum', 'Dyson', 'Appliances', 28900, 44900, 4.7, 2910, 4, 'Trending', 'Appliances',
     'Cord-free lightweight stick vacuum with De-tangling Motorbar and 40 min fade-free suction.',
     'Up to 40 Mins Cordless Run\nWhole-Machine HEPA Filtration\nConverts to Handheld Easily\nHygienic Point-and-Shoot Bin',
     'Suction: 115 AW\nWeight: 2.5 kg\nCharge Time: 5 hrs\nTools: 4 Attachments'),
    ('Hawkins Contura Pressure Cooker 5L', 'Hawkins', 'Home & Kitchen', 1849, 2450, 4.6, 29400, 40, 'Bestseller', 'Home & Kitchen',
     'Hard-anodized curved body cooker for easy stirring, faster heating & zero corrosion.',
     '5L Hard Anodized Aluminium\nStays Looking New for Years\nRounded Sides for Easy Stirring\nStay-Cool Bakelite Handle',
     'Capacity: 5 Litres\nBase: Gas Stove Compatible\nThickness: 3.25 mm\nWarranty: 5 Years'),
    ('Pigeon Ceramic Dinner Set (18 pcs)', 'Pigeon', 'Home & Kitchen', 2199, 3999, 4.4, 3890, 17, 'Hot Deal', 'Home & Kitchen',
     'Microwave-safe glossy bone-china style dining set serving 6 with subtle gold rim accent.',
     '18 Pieces (Service for 6)\nLead-Free & Food-Grade\nMicrowave & Dishwasher Safe\nScratch-Resistant Glaze',
     'Includes: 6 Dinner, 6 Side, 6 Bowls\nFinish: Matte White\nWeight: 4.8 kg'),
    ('Cello H2O Stainless Bottle Pack (2)', 'Cello', 'Home & Kitchen', 699, 1199, 4.4, 15400, 48, 'Value Pick', 'Flask',
     'Twin pack of 1L lightweight stainless steel fridge bottles with leak-proof screw caps.',
     'Pack of 2 x 1L Bottles\n304 Grade Rust-Free Steel\nOdour-Free & BPA-Free\nFits Fridge & Car Holders',
     'Capacity: 1000 ml each\nType: Single Wall\nCare: Easy Wash'),
    ('L’Oreal Hyaluronic Moisture Shampoo', 'L’Oreal', 'Beauty', 449, 799, 4.5, 19800, 38, 'Bestseller', 'Beauty',
     '72-hour deep hydration shampoo infused with Hyaluronic Acid for plump, bouncy hair.',
     'Infused with Hyaluronic Acid\n72H Weightless Moisture Lock\nAdds Volume & Shine\nLarge 650 ml Pump Bottle',
     'Volume: 650 ml\nHair Type: Dry & Dehydrated\nParaben-Free: Yes'),
    ('Cetaphil Gentle Skin Cleanser 250ml', 'Cetaphil', 'Beauty', 399, 479, 4.7, 34500, 50, 'Bestseller', 'Cream',
     'Dermatologist-recommended non-foaming face wash for sensitive & dry skin with Niacinamide.',
     'Soap-Free & Fragrance-Free\nDefends 5 Signs of Sensitivity\nWith Vitamin B3 & Panthenol\nHydrates While Cleansing',
     'Volume: 250 ml\nSkin Type: Dry to Normal\npH Balanced: Yes'),
    ('Lakme Absolute Matte Lipstick', 'Lakme', 'Beauty', 499, 799, 4.3, 12100, 29, 'Trending', 'Beauty',
     'Rich one-stroke velvet matte color enriched with Argan oil for soft 16-hour comfort.',
     'One-Stroke Intense Pigment\n16-Hour Matte Comfort\nArgan Oil Enriched\nLightweight Non-Drying',
     'Shade: Rose Espresso\nWeight: 3.6 g\nFinish: Velvet Matte'),
    ('Cosco Torino Size 5 Football', 'Cosco', 'Sports', 699, 1099, 4.4, 9870, 35, 'Value Pick', 'Sports',
     'Hand-stitched waterproof PU football with butyl bladder for consistent bounce & durability.',
     'Official Size 5 Match Ball\n32-Panel Hand-Stitched PU\nHigh Air-Retention Bladder\nAll-Weather Water Resistant',
     'Size: 5\nMaterial: PU Leather\nSurface: Grass & Turf'),
    ('Boldfit Rubber Yoga Mat (6mm)', 'Boldfit', 'Sports', 599, 1499, 4.5, 16200, 44, 'Hot Deal', 'Sports',
     'Extra-thick anti-slip EVA yoga & workout mat with carry strap for joint-safe home fitness.',
     '6mm High-Density Cushion\nDual-Sided Anti-Slip Grip\nSweat & Water Resistant\nFree Carry Strap Included',
     'Dimensions: 183 x 61 cm\nThickness: 6 mm\nMaterial: Eco EVA'),
    ('Atomic Habits by James Clear', 'Penguin', 'Books', 499, 799, 4.9, 64500, 50, 'Bestseller', 'Books',
     'The global bestselling guide to building good habits, breaking bad ones, and mastering tiny changes.',
     'Original Paperback Edition\nProven 4-Step Habit Framework\n320 Pages Crisp Print\n#1 International Bestseller',
     'Author: James Clear\nPublisher: Penguin Random House\nPages: 320\nLanguage: English'),
    ('The Psychology of Money', 'Jaico', 'Books', 329, 399, 4.8, 52100, 46, 'Bestseller', 'Books',
     'Timeless lessons on wealth, greed, and happiness by award-winning author Morgan Housel.',
     'International Bestseller\n19 Short Captivating Stories\nPaperback Edition\nIdeal for Young Earners',
     'Author: Morgan Housel\nPublisher: Jaico\nPages: 252\nLanguage: English'),
    ('Tata Tea Gold Leaf (1 kg)', 'Tata', 'Grocery', 549, 690, 4.6, 28400, 42, 'Value Pick', 'Grocery',
     'Signature blend of 85% Assam CTC and 15% gently rolled long leaves for rich aroma.',
     'Rich Aroma & Strong Taste\n15% Long Leaf Blend\nHygienic Fresh-Lock Pack\nValue Family Pack (1 kg)',
     'Weight: 1 kg\nShelf Life: 12 Months\nOrigin: Assam, India'),
]

# 4 New Restaurants + 34 Extra Dishes -> Total 10 Restaurants, 64 Dishes
NEW_RESTAURANTS = [
    {
        'name': 'Saravana Bhavan Heritage',
        'location': 'Mylapore, Chennai',
        'cuisine': 'Pure Veg, South Indian, Meals, Sweets',
        'rating': Decimal('4.6'),
        'reviews_count': 24800,
        'delivery_time_mins': 22,
        'delivery_time_label': '20-25 mins',
        'distance_km': Decimal('1.9'),
        'cost_for_two': 320,
        'offer_text': '30% OFF up to ₹90',
        'is_pure_veg': True,
        'is_promoted': True,
        'image': 'restaurants/dosa.jpg',
        'menu': [
            ('Special South Indian Full Meals', 'Meals', 'Steaming rice, sambar, rasam, vatha kuzhambu, kootu, poriyal, appalam, curd & payasam.', 189, 229, 4.8, 6200, True, True, 'menu/dosa.jpg', ''),
            ('Ven Pongal & Vada Combo', 'Tiffin & Dosa', 'Melt-in-mouth ghee pepper pongal paired with crispy medu vada and spicy sambar.', 125, 149, 4.7, 3890, True, True, 'menu/dosa.jpg', ''),
            ('Onion Rava Masala Dosa', 'Tiffin & Dosa', 'Lacy crispy semolina crepe studded with onions, green chillies & cashews.', 145, None, 4.6, 2410, True, False, 'menu/dosa.jpg', ''),
            ('Podi Idli (Ghee Tossed)', 'Starters', 'Soft mini idlis coated generously in roasted lentil podi and fragrant cow ghee.', 115, 139, 4.7, 3120, True, True, 'menu/dosa.jpg', ''),
            ('Badam Halwa Cup (100g)', 'Desserts', 'Slow-simmered royal almond sweet enriched with saffron strands and pure ghee.', 135, None, 4.9, 1980, True, True, '', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'),
        ],
    },
    {
        'name': 'Buhari Royal Kitchen',
        'location': 'Mount Road, Chennai',
        'cuisine': 'Biryani, Mughlai, Kebabs, Starters',
        'rating': Decimal('4.5'),
        'reviews_count': 15900,
        'delivery_time_mins': 28,
        'delivery_time_label': '25-35 mins',
        'distance_km': Decimal('2.8'),
        'cost_for_two': 600,
        'offer_text': '₹150 OFF above ₹399',
        'is_pure_veg': False,
        'is_promoted': True,
        'image': 'restaurants/biryani.jpg',
        'menu': [
            ('Original Chicken 65 (1951 Recipe)', 'Starters', 'The legendary crisp red spiced deep-fried boneless chicken born at Buhari.', 279, 329, 4.9, 7800, False, True, 'menu/kfc.jpg', ''),
            ('Hyderabadi Chicken Dum Biryani', 'Biryani', 'Long-grain saffron basmati slow-sealed with marinated chicken, mint & fried onions.', 319, 369, 4.7, 5120, False, True, 'menu/biryani.jpg', ''),
            ('Mutton Seekh Kebab (6 pcs)', 'Kebabs', 'Juicy minced mutton skewers char-grilled over glowing charcoal with mint chutney.', 349, None, 4.6, 1840, False, False, 'menu/punjabi.jpg', ''),
            ('Paneer Tikka Masala Roll', 'Rolls', 'Flaky paratha wrapped around smoky paneer tikka, onions & tangy green chutney.', 189, 219, 4.4, 1290, True, False, 'menu/punjabi.jpg', ''),
            ('Rose Falooda Royal', 'Beverages', 'Chilled rose milk layered with vermicelli, sabja seeds, jelly & vanilla scoop.', 149, None, 4.7, 2310, True, True, '', 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=600&q=80'),
        ],
    },
    {
        'name': 'Burger King Express',
        'location': 'Express Avenue, Chennai',
        'cuisine': 'Burgers, Wraps, Fries, Shakes',
        'rating': Decimal('4.4'),
        'reviews_count': 11200,
        'delivery_time_mins': 21,
        'delivery_time_label': '18-24 mins',
        'distance_km': Decimal('1.6'),
        'cost_for_two': 400,
        'offer_text': '50% OFF up to ₹100',
        'is_pure_veg': False,
        'is_promoted': False,
        'image': '',
        'image_url': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
        'menu': [
            ('Crispy Veg Whopper', 'Burgers', 'Signature flame-style mega veg patty with tomatoes, lettuce, pickles & creamy mayo.', 169, 219, 4.5, 4200, True, True, '', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'),
            ('Fiery Chicken Whopper', 'Burgers', 'Spicy juicy grilled chicken patty stacked high in a toasted XL sesame bun.', 219, 269, 4.6, 3890, False, True, 'menu/kfc.jpg', ''),
            ('Cheesy Loaded Fries', 'Sides', 'Golden fries smothered with warm cheddar cheese sauce and sliced jalapenos.', 149, 179, 4.4, 2150, True, False, '', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80'),
            ('Crispy Paneer Wrap', 'Wraps', 'Soft tortilla loaded with crunchy paneer strips, lettuce & chipotle sauce.', 159, None, 4.3, 1480, True, False, 'menu/kfc.jpg', ''),
            ('Thick Oreo Chocolate Shake', 'Beverages', 'Creamy milkshake blended thick with crushed Oreo cookies & chocolate drizzle.', 159, 199, 4.8, 3420, True, True, '', 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=600&q=80'),
        ],
    },
    {
        'name': 'The Dessert & Bakery Co.',
        'location': 'Besant Nagar, Chennai',
        'cuisine': 'Desserts, Cakes, Pastries, Beverages',
        'rating': Decimal('4.8'),
        'reviews_count': 8400,
        'delivery_time_mins': 23,
        'delivery_time_label': '20-28 mins',
        'distance_km': Decimal('2.2'),
        'cost_for_two': 380,
        'offer_text': '20% OFF + Free Brownie',
        'is_pure_veg': True,
        'is_promoted': True,
        'image': '',
        'image_url': 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80',
        'menu': [
            ('Belgian Chocolate Truffle Pastry', 'Cakes & Pastries', 'Silky 70% dark chocolate ganache layered between moist cocoa sponge.', 169, 209, 4.9, 3600, True, True, '', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'),
            ('Red Velvet Cream Cheese Jar', 'Cakes & Pastries', 'Classic crimson velvet crumbs layered with tangy whipped cream cheese frosting.', 219, 259, 4.8, 2410, True, True, '', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'),
            ('Walnut Fudge Brownie', 'Brownies', 'Crackly-top gooey dark chocolate brownie studded with roasted California walnuts.', 139, None, 4.7, 2980, True, True, '', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'),
            ('Blueberry Cheesecake Slice', 'Cakes & Pastries', 'Creamy baked Philadelphia-style cheesecake topped with wild blueberry compote.', 249, 299, 4.8, 1790, True, False, '', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'),
            ('Classic Cold Coffee (350ml)', 'Beverages', 'Rich espresso blended icy-smooth with milk, vanilla & cocoa dusting.', 129, None, 4.6, 2120, True, False, '', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80'),
        ],
    },
]

# Extra signature dishes for existing restaurants (+14 dishes)
EXTRA_DISHES = [
    ('Dindigul Thalappakatti', ('Chicken Kothu Parotta', 'Main Course', 'Minced flaky parotta sizzled on tawa with spiced chicken salna, egg & curry leaves.', 239, 279, 4.7, 2940, False, True, 'menu/biryani.jpg', '')),
    ('Dindigul Thalappakatti', ('Egg Dum Biryani', 'Biryani', 'Fragrant Thalappakatti rice layered with 2 masala boiled eggs & mint.', 219, None, 4.5, 1650, False, False, 'menu/biryani.jpg', '')),
    ('Sangeetha Veg Restaurant', ('Rava Kesari (Ghee Rich)', 'Desserts', 'Warm saffron semolina sweet loaded with roasted cashews & raisins.', 85, None, 4.7, 2100, True, False, 'menu/dosa.jpg', '')),
    ('Sangeetha Veg Restaurant', ('Onion Uthappam', 'Tiffin & Dosa', 'Thick fluffy fermented dosa pancake topped with caramelized onions & chillies.', 120, None, 4.6, 1780, True, False, 'menu/dosa.jpg', '')),
    ('Oven Story Pizza', ('Margherita Classic Pizza', 'Pizzas', 'Hand-stretched crust layered with San Marzano style sauce, mozzarella & basil.', 249, 299, 4.5, 1920, True, True, '', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80')),
    ('Oven Story Pizza', ('BBQ Chicken Loaded Pizza', 'Pizzas', 'Sweet smoky BBQ chicken, caramelised onions & double cheese pull.', 419, 499, 4.7, 1640, False, False, '', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80')),
    ('KFC Express', ('Popcorn Chicken Regular', 'Buckets & Chicken', 'Bite-sized crunchy boneless chicken poppers seasoned in signature spices.', 159, 189, 4.5, 2940, False, True, 'menu/kfc.jpg', '')),
    ('KFC Express', ('Hot Wings (6 pcs)', 'Buckets & Chicken', 'Crispy fiery bone-in wings marinated overnight for bold punchy heat.', 249, 299, 4.6, 2120, False, False, 'menu/kfc.jpg', '')),
    ('Punjabi Dhaba & Grill', ('Tandoori Roti (2 pcs)', 'Breads', 'Whole-wheat clay oven rotis brushed lightly with desi ghee.', 69, None, 4.5, 1450, True, False, 'menu/punjabi.jpg', '')),
    ('Punjabi Dhaba & Grill', ('Kadai Paneer Gravy', 'Curries', 'Fresh paneer & crisp capsicum simmered in aromatic crushed coriander gravy.', 259, 299, 4.6, 1980, True, False, 'menu/punjabi.jpg', '')),
    ('Punjabi Dhaba & Grill', ('Gulab Jamun (3 pcs)', 'Desserts', 'Soft warm khoya dumplings drenched in cardamom-rose sugar syrup.', 99, None, 4.8, 2540, True, True, '', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80')),
    ('Chai & Wok House', ('Gobi Manchurian Dry', 'Momos & Starters', 'Crispy cauliflower florets tossed in garlicky tangy Indo-Chinese sauce.', 169, 199, 4.5, 1740, True, True, 'menu/wok.jpg', '')),
    ('Chai & Wok House', ('Veg Schezwan Momos (8 pcs)', 'Momos & Starters', 'Pan-tossed dumplings glazed in fiery house Schezwan chilli sauce.', 169, None, 4.6, 1890, True, False, 'menu/wok.jpg', '')),
    ('Chai & Wok House', ('Chicken Hakka Noodles', 'Noodles & Rice', 'Wok-seared noodles loaded with tender chicken strips & crisp bell peppers.', 219, 259, 4.6, 2320, False, True, 'menu/wok.jpg', '')),
]


class Command(BaseCommand):
    help = 'Add 36 more products, 4 more restaurants, and 34 more menu items (idempotent).'

    def handle(self, *args, **options):
        p_added = 0
        for row in MORE_PRODUCTS:
            name, brand, cat, price, mrp, rating, reviews, stock, badge, img_key, desc, hl, specs = row
            _, created = Product.objects.update_or_create(
                name=name,
                defaults={
                    'brand': brand,
                    'category': cat,
                    'price': Decimal(str(price)),
                    'original_price': Decimal(str(mrp)),
                    'rating': Decimal(str(rating)),
                    'reviews_count': reviews,
                    'stock': stock,
                    'badge': badge,
                    'image_url': IMG_MAP[img_key],
                    'description': desc,
                    'highlights': hl,
                    'specifications': specs,
                    'warranty': '1 Year Manufacturer Warranty' if cat in ('Mobiles', 'Electronics', 'Appliances') else 'No Warranty (Quality Checked)',
                    'return_policy': '7 Days Easy Replacement' if cat not in ('Books', 'Grocery', 'Beauty') else 'Non-Returnable (Replace if Damaged)',
                    'delivery_text': 'Free delivery by Tomorrow' if price >= 499 else '₹40 delivery (Free above ₹499)',
                    'is_assured': True,
                },
            )
            if created:
                p_added += 1

        # Also enrich existing products that don't have specifications yet
        for prod in Product.objects.filter(specifications=''):
            prod.specifications = (
                f"Brand: {prod.brand or 'RoshMart'}\n"
                f"Category: {prod.category}\n"
                f"Payment: Cash on Delivery Only\n"
                f"Warranty: {prod.warranty}"
            )
            prod.save(update_fields=['specifications'])

        r_added, m_added = 0, 0
        for r in NEW_RESTAURANTS:
            data = dict(r)
            menu_list = data.pop('menu')
            name = data.pop('name')
            rest, rc = Restaurant.objects.update_or_create(name=name, defaults=data)
            if rc:
                r_added += 1
            for m in menu_list:
                m_name, m_cat, m_desc, m_price, m_mrp, m_rating, m_rev, is_veg, is_bs, m_img, m_url = m
                _, mc = MenuItem.objects.update_or_create(
                    restaurant=rest,
                    name=m_name,
                    defaults={
                        'category': m_cat,
                        'description': m_desc,
                        'price': Decimal(str(m_price)),
                        'original_price': Decimal(str(m_mrp)) if m_mrp else None,
                        'rating': Decimal(str(m_rating)),
                        'reviews_count': m_rev,
                        'is_veg': is_veg,
                        'is_bestseller': is_bs,
                        'image': m_img or None,
                        'image_url': m_url,
                    },
                )
                if mc:
                    m_added += 1

        for rest_name, m in EXTRA_DISHES:
            rest = Restaurant.objects.filter(name=rest_name).first()
            if not rest:
                continue
            m_name, m_cat, m_desc, m_price, m_mrp, m_rating, m_rev, is_veg, is_bs, m_img, m_url = m
            _, mc = MenuItem.objects.update_or_create(
                restaurant=rest,
                name=m_name,
                defaults={
                    'category': m_cat,
                    'description': m_desc,
                    'price': Decimal(str(m_price)),
                    'original_price': Decimal(str(m_mrp)) if m_mrp else None,
                    'rating': Decimal(str(m_rating)),
                    'reviews_count': m_rev,
                    'is_veg': is_veg,
                    'is_bestseller': is_bs,
                    'image': m_img or None,
                    'image_url': m_url,
                },
            )
            if mc:
                m_added += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Expanded! Total Products: {Product.objects.count()} (+{p_added}), '
                f'Restaurants: {Restaurant.objects.count()} (+{r_added}), '
                f'Menu Items: {MenuItem.objects.count()} (+{m_added}).'
            )
        )
