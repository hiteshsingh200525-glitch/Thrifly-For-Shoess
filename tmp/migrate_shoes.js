import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, addDoc, serverTimestamp, doc, updateDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDRAjODFzLheqRhZz8ldREgXm7rsc_e34s",
  authDomain: "thriftly-shoes.firebaseapp.com",
  projectId: "thriftly-shoes",
  storageBucket: "thriftly-shoes.firebasestorage.app",
  messagingSenderId: "354604727974",
  appId: "1:354604727974:web:8a7031976f8182320fbe67",
  measurementId: "G-86RTWMEPNL"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function migrate() {
  console.log("Starting migration...");
  
  const dummySeller = {
    contactName: "Rahul Sharma",
    phoneNumber: "+91 9876543210",
    address: "Mumbai, India"
  };

  try {
    // 1. Move from 'Products' to 'shoes'
    const productsRef = collection(db, 'Products');
    const productsSnapshot = await getDocs(productsRef);
    console.log(`Found ${productsSnapshot.size} products in 'Products' collection.`);

    for (const docSnap of productsSnapshot.docs) {
      const data = docSnap.data();
      const shoeData = {
        shoeName: data.name || 'Unnamed Shoe',
        brand: data.brand || 'Unknown',
        price: data.price || 0,
        size: data.size || 'N/A',
        description: data.description || '',
        imageUrl: data.imageUrl || '',
        createdAt: data.createdAt || serverTimestamp(),
        sellerId: data.sellerId || 'legacy',
        sellerName: data.sellerName || 'Legacy Seller',
        sellerEmail: data.sellerEmail || 'No Email',
        sellerDetails: dummySeller
      };
      
      console.log(`Migrating '${shoeData.shoeName}' to 'shoes' collection...`);
      await addDoc(collection(db, 'shoes'), shoeData);
    }

    // 2. Check 'shoes' for missing sellerDetails
    const shoesRef = collection(db, 'shoes');
    const shoesSnapshot = await getDocs(shoesRef);
    console.log(`Checking ${shoesSnapshot.size} documents in 'shoes' collection...`);

    for (const docSnap of shoesSnapshot.docs) {
      const data = docSnap.data();
      if (!data.sellerDetails) {
        console.log(`Updating missing sellerDetails for '${data.shoeName || data.name}'...`);
        await updateDoc(doc(db, 'shoes', docSnap.id), {
          sellerDetails: dummySeller,
          shoeName: data.shoeName || data.name || 'Unnamed Shoe' // Also fix name field if legacy
        });
      }
    }

    console.log("Migration completed successfully!");
  } catch (err) {
    console.error("Migration failed:", err);
  }
}

migrate();
