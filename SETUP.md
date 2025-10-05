# Solana Web Wallet - Backend Setup Guide

This guide will help you set up the Solana Web Wallet with Drizzle ORM and PostgreSQL backend.

## Prerequisites

- Node.js 18+ 
- PostgreSQL database
- npm or yarn

## Environment Setup

1. Copy the environment variables template:
```bash
cp .env.example .env
```

2. Update `.env` with your database credentials:
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/solana_wallet"

# JWT Secret (generate a secure random string)
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Next.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret-change-this-in-production"
```

## Database Setup

1. Create a PostgreSQL database:
```sql
CREATE DATABASE solana_wallet;
```

2. Install dependencies:
```bash
npm install
```

3. Generate database migrations:
```bash
npm run db:generate
```

4. Run migrations to create tables:
```bash
npm run db:migrate
```

Alternatively, you can push the schema directly to the database:
```bash
npm run db:push
```

## Running the Application

1. Start the development server:
```bash
npm run dev
```

2. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The application uses two main tables:

### Users Table
- `id`: UUID primary key
- `email`: Unique email address
- `password`: Hashed password
- `created_at`: Timestamp
- `updated_at`: Timestamp

### Wallets Table
- `id`: UUID primary key
- `user_id`: Foreign key to users table
- `name`: Wallet display name
- `public_key`: Solana public key (base58)
- `encrypted_private_key`: Encrypted private key
- `mnemonic`: Optional mnemonic phrase
- `is_active`: Boolean flag
- `created_at`: Timestamp
- `updated_at`: Timestamp

## Security Features

- **Password Hashing**: User passwords are hashed using bcrypt
- **JWT Authentication**: Secure token-based authentication
- **Encrypted Private Keys**: Private keys are encrypted using AES-256-CBC
- **Database Security**: Private keys are never stored in plain text

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Wallets
- `GET /api/wallets` - Get user's wallets
- `POST /api/wallets` - Create new wallet
- `GET /api/wallets/[id]` - Get specific wallet
- `POST /api/wallets/[id]` - Decrypt wallet (requires password)

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:generate` - Generate database migrations
- `npm run db:migrate` - Run database migrations
- `npm run db:push` - Push schema to database
- `npm run db:studio` - Open Drizzle Studio

## Migration from localStorage

The application has been updated to use a database backend instead of localStorage. Users will need to:

1. Create a new account
2. Import their existing wallets using the recovery phrase or private key
3. Set a password for each wallet

## Production Considerations

1. **Environment Variables**: Use strong, unique secrets for JWT_SECRET and NEXTAUTH_SECRET
2. **Database Security**: Ensure your PostgreSQL database is properly secured
3. **HTTPS**: Always use HTTPS in production
4. **Backup**: Implement regular database backups
5. **Monitoring**: Set up monitoring for the application and database

## Troubleshooting

### Database Connection Issues
- Verify your DATABASE_URL is correct
- Ensure PostgreSQL is running
- Check firewall settings

### Migration Issues
- Make sure the database exists
- Check user permissions
- Verify the schema is correct

### Authentication Issues
- Verify JWT_SECRET is set
- Check token expiration
- Ensure proper CORS settings
