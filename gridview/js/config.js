// Gridview: samma Firebase-projekt som Olles lista. Det här är inga hemligheter, skyddet ligger i
// inloggningen och i reglerna (olleslista/firebase/firestore.rules, stycket "Gridview").
export const FIREBASE = {
  apiKey: 'AIzaSyDNSv5NkUrXDFkH-Gynp5C_oiYkDs77xnc',
  authDomain: 'wishlist-5558c.firebaseapp.com',
  projectId: 'wishlist-5558c',
  storageBucket: 'wishlist-5558c.firebasestorage.app',
  messagingSenderId: '208851412844',
  appId: '1:208851412844:web:59de2950b620744b0d7549',
};

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
export const TILES = {
  photo: { url: ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}?blankTile=false', max: 19, credit: 'Flygbild: Esri, Maxar, Earthstar Geographics' },
  names: { url: ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', max: 19 },
  roads: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, credit: '© OpenStreetMap' },
};
export const TERRAIN = { url: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', zoom: 14 };
