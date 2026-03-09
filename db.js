const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',        
  database: 'my_node_app'  
});

db.connect((err) => {
  if (err) {
    console.log('DB Connection Failed:', err);
    return;
  }
  console.log('MySQL Connected!');
});

module.exports = db;