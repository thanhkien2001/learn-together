#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Setup script for Learn Together on WSL
echo -e "${BLUE}"
echo "=========================================="
echo "  Learn Together - Setup Script for WSL"
echo "=========================================="
echo -e "${NC}"

# Step 1: Check and install Node.js
print_info "Checking Node.js installation..."
if command_exists node; then
    NODE_VERSION=$(node --version)
    print_success "Node.js is installed: $NODE_VERSION"
else
    print_warning "Node.js is not installed. Installing Node.js 18.x..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
    if command_exists node; then
        print_success "Node.js installed successfully: $(node --version)"
    else
        print_error "Failed to install Node.js"
        exit 1
    fi
fi

# Check npm
if command_exists npm; then
    print_success "npm is installed: $(npm --version)"
else
    print_error "npm is not installed"
    exit 1
fi

# Step 2: Check and install MongoDB
print_info "Checking MongoDB installation..."
if command_exists mongod; then
    print_success "MongoDB is installed: $(mongod --version | head -n 1)"
else
    print_warning "MongoDB is not installed. Installing MongoDB..."
    
    # Import MongoDB GPG key
    curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
    
    # Add MongoDB repository
    echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
    
    # Update and install
    sudo apt update
    sudo apt install -y mongodb-org
    
    if command_exists mongod; then
        print_success "MongoDB installed successfully"
    else
        print_error "Failed to install MongoDB"
        exit 1
    fi
fi

# Step 3: Start MongoDB
print_info "Starting MongoDB..."
if sudo systemctl status mongod >/dev/null 2>&1; then
    if sudo systemctl is-active --quiet mongod; then
        print_success "MongoDB is already running"
    else
        sudo systemctl start mongod
        sudo systemctl enable mongod
        print_success "MongoDB started"
    fi
else
    print_warning "MongoDB service not available. You may need to start MongoDB manually:"
    print_warning "  mongod --dbpath ~/mongodb-data --bind_ip 127.0.0.1"
    print_warning "Or create data directory: sudo mkdir -p /data/db && sudo chown -R \$USER:\$USER /data/db"
fi

# Step 4: Install backend dependencies
print_info "Installing backend dependencies..."
if [ -d "backend" ]; then
    cd backend
    if [ ! -d "node_modules" ]; then
        npm install
        print_success "Backend dependencies installed"
    else
        print_success "Backend dependencies already installed"
    fi
    cd ..
else
    print_error "Backend directory not found"
    exit 1
fi

# Step 5: Install frontend dependencies
print_info "Installing frontend dependencies..."
if [ -d "frontend" ]; then
    cd frontend
    if [ ! -d "node_modules" ]; then
        npm install
        print_success "Frontend dependencies installed"
    else
        print_success "Frontend dependencies already installed"
    fi
    cd ..
else
    print_error "Frontend directory not found"
    exit 1
fi

# Step 6: Create .env files
print_info "Setting up environment files..."

# Backend .env
if [ -f "backend/.env.example" ] && [ ! -f "backend/.env" ]; then
    cp backend/.env.example backend/.env
    print_success "Created backend/.env from .env.example"
    print_warning "Please update backend/.env with your actual configuration"
elif [ -f "backend/.env" ]; then
    print_success "backend/.env already exists"
else
    print_warning "backend/.env.example not found. Creating basic .env file..."
    cat > backend/.env << EOF
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/learn-together
STREAM_API_KEY=your_stream_api_key_here
STREAM_API_SECRET=your_stream_api_secret_here
JWT_SECRET_KEY=your_jwt_secret_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
FRONTEND_URL=http://localhost:5173
EOF
    print_success "Created backend/.env"
    print_warning "Please update backend/.env with your actual configuration"
fi

# Frontend .env
if [ -f "frontend/.env.example" ] && [ ! -f "frontend/.env" ]; then
    cp frontend/.env.example frontend/.env
    print_success "Created frontend/.env from .env.example"
    print_warning "Please update frontend/.env with your actual configuration"
elif [ -f "frontend/.env" ]; then
    print_success "frontend/.env already exists"
else
    print_warning "frontend/.env.example not found. Creating basic .env file..."
    echo "VITE_STREAM_API_KEY=your_stream_api_key_here" > frontend/.env
    print_success "Created frontend/.env"
    print_warning "Please update frontend/.env with your actual configuration"
fi

# Step 7: Test MongoDB connection
print_info "Testing MongoDB connection..."
if [ -f "backend/.env" ]; then
    cd backend
    if npm run test:db >/dev/null 2>&1; then
        print_success "MongoDB connection test passed"
    else
        print_warning "MongoDB connection test failed. Please check:"
        print_warning "  1. MongoDB is running"
        print_warning "  2. MONGO_URI in backend/.env is correct"
        print_warning "  3. Run 'npm run test:db' in backend directory for details"
    fi
    cd ..
else
    print_warning "Cannot test MongoDB connection - backend/.env not found"
fi

# Summary
echo ""
echo -e "${GREEN}=========================================="
echo "  Setup Complete! 🎉"
echo "==========================================${NC}"
echo ""
print_info "Next steps:"
echo "  1. Update backend/.env with your Stream API keys and JWT secret"
echo "  2. Update frontend/.env with your Stream API key"
echo "  3. Generate JWT secret: node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\""
echo "  4. Start backend: cd backend && npm run dev"
echo "  5. Start frontend: cd frontend && npm run dev"
echo ""
print_info "Get Stream API keys from: https://getstream.io/"
print_info "Get OpenRouter API key from: https://openrouter.ai/ (optional)"
echo ""
print_success "Happy coding! 🚀"

