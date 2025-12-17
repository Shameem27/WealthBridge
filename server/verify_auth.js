const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

const API_URL = 'http://localhost:5000/api/auth';

const runTests = async () => {
    console.log('Starting Auth Verification...');

    // 1. Test Registration
    const testUser = {
        full_name: 'Test User',
        email: `test${Date.now()}@example.com`,
        password: 'Password123!',
        confirm_password: 'Password123!', // Not sent to server but good for knowing
        phone: '1234567890'
    };

    try {
        console.log(`\n1. Registering user: ${testUser.email}`);
        const regRes = await axios.post(`${API_URL}/register`, {
            full_name: testUser.full_name,
            email: testUser.email,
            password: testUser.password,
            phone: testUser.phone
        });
        console.log('✅ Registration Successful:', regRes.data.user.email);

        if (regRes.data.user.full_name !== testUser.full_name) console.error('❌ Name mismatch');
        if (regRes.data.user.phone !== testUser.phone) console.error('❌ Phone mismatch');

    } catch (error) {
        console.error('❌ Registration Failed:', error.response?.data || error.message);
    }

    // 2. Test Login
    try {
        console.log(`\n2. Logging in user: ${testUser.email}`);
        const loginRes = await axios.post(`${API_URL}/login`, {
            email: testUser.email,
            password: testUser.password
        });
        console.log('✅ Login Successful:', loginRes.data.user.email);

        if (loginRes.data.user.full_name !== testUser.full_name) console.error('❌ Name mismatch on login');

    } catch (error) {
        console.error('❌ Login Failed:', error.response?.data || error.message);
    }

    // 3. Test Invalid Login
    try {
        console.log('\n3. Testing Invalid Login');
        await axios.post(`${API_URL}/login`, {
            email: testUser.email,
            password: 'WrongPassword'
        });
        console.error('❌ Invalid Login should have failed but succeeded');
    } catch (error) {
        if (error.response?.status === 401) {
            console.log('✅ Invalid Login handled correctly (401)');
        } else {
            console.error('❌ Unexpected error for invalid login:', error.message);
        }
    }
};

runTests();
