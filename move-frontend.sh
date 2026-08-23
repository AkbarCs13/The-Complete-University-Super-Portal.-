

set -e

echo "📦 Creating frontend/ directory..."
mkdir -p frontend

echo "📁 Moving frontend files..."
mv src frontend/src
mv public frontend/public
mv index.html frontend/index.html
mv vite.config.ts frontend/vite.config.ts
mv tsconfig.json frontend/tsconfig.json
mv .env.example frontend/.env.example 2>/dev/null || true

# Move the frontend package.json but keep the root one as a monorepo delegator
cp package.json frontend/package.json

# Update root package.json to delegate to frontend/
cat > package.json << 'EOF'
{
  "name": "university-super-portal",
  "private": true,
  "version": "1.0.0",
  "description": "University Super Portal — monorepo root. Frontend in /frontend, backend in /backend.",
  "scripts": {
    "dev:frontend": "npm --prefix frontend run dev",
    "dev:backend": "npm --prefix backend run dev",
    "build": "npm --prefix frontend run build",
    "preview": "npm --prefix frontend run preview",
    "seed": "npm --prefix backend run seed",
    "start:backend": "npm --prefix backend run start",
    "install:all": "npm --prefix frontend install && npm --prefix backend install"
  }
}
EOF

# Update frontend package.json name
cd frontend
node -e "
const pkg = require('./package.json');
pkg.name = 'university-super-portal-frontend';
pkg.version = '1.0.0';
require('fs').writeFileSync('./package.json', JSON.stringify(pkg, null, 2) + '\n');
" 2>/dev/null || true
cd ..

echo ""
echo "✅ Frontend moved to frontend/"
echo ""
echo "Project structure:"
echo "  project/"
echo "  ├── backend/"
echo "  ├── frontend/"
echo "  │   ├── src/"
echo "  │   ├── public/"
echo "  │   ├── index.html"
echo "  │   ├── vite.config.ts"
echo "  │   ├── tsconfig.json"
echo "  │   └── package.json"
echo "  ├── package.json  (root delegator)"
echo "  └── README.md"
echo ""
echo "Commands:"
echo "  cd frontend && npm install && npm run dev    # start frontend"
echo "  cd backend && npm install && npm run dev     # start backend"
echo "  npm run build                                # build frontend from root"
echo ""
