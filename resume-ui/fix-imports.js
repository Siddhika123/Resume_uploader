const fs = require('fs');
const path = require('path');

// Function to count directory depth from app/api
function getRelativePath(filePath) {
  const parts = filePath.split(path.sep);
  const apiIndex = parts.indexOf('api');
  if (apiIndex === -1) return '../../../lib/';
  
  // Count directories after 'api'
  const depth = parts.length - apiIndex - 2; // -2 for api folder and filename
  return '../'.repeat(depth + 3) + 'lib/'; // +3 to go from api -> resume-ui -> lib
}

// Function to fix imports in a file
function fixImports(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const relativePath = getRelativePath(filePath);
  
  // Replace @/lib/ with correct relative path
  content = content.replace(/@\/lib\//g, relativePath);
  
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Fixed: ${filePath}`);
}

// Recursively find all .js files in app/api
function findApiRoutes(dir) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      findApiRoutes(fullPath);
    } else if (file.endsWith('.js')) {
      fixImports(fullPath);
    }
  });
}

// Start from app/api
const apiDir = path.join(__dirname, 'app', 'api');
console.log('Fixing imports in:', apiDir);
findApiRoutes(apiDir);
console.log('Done!');
