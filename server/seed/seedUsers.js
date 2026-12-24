const bcrypt = require('bcryptjs');

const {
  generateStrongPassword,
  resolveAdminCredentials,
  writeLocalCredentials
} = require('../utils/credentials');

async function getUsers({ adminCredentials = null } = {}) {
  // No hardcoded passwords. Admin comes from ADMIN_EMAIL/ADMIN_PASSWORD;
  // in local dev a strong random one is generated (printed once + written
  // to the gitignored server/.admin-credentials.local.txt). In production
  // ADMIN_PASSWORD must be set or this throws — unless the caller passes
  // pre-resolved adminCredentials (auto-seed does this so content can seed
  // even before ADMIN_PASSWORD is configured; see seed/autoSeed.js).
  const admin = adminCredentials || resolveAdminCredentials({ deferWrite: true });
  const adminPasswordHash = await bcrypt.hash(admin.password, 10);
  // Placeholder only — every demo user below gets its OWN random password
  // assigned after the array is built (see bottom of this function).
  const defaultPasswordHash = null;

  const users = [
    {
      fullName: process.env.ADMIN_NAME || 'Admin User',
      email: admin.email,
      phone: process.env.ADMIN_PHONE || '9999999999',
      city: 'Delhi',
      password: adminPasswordHash,
      role: 'admin',
      bio: 'TripShare India Community Lead & Alpine Trekker. Explorer of high mountain passes and coastal highways.',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Adventure',
      interests: ['Mountains', 'Trekking', 'Road Trips', 'Photography'],
      budgetLevel: 'Moderate',
      adventureLevel: 'High',
      accommodationPref: 'Homestays',
      transportPref: 'Self-Drive / Bikes',
      groupPreference: 'Small Group',
      destinationsVisited: ['Ladakh', 'Spiti Valley', 'Goa', 'Rishikesh'],
      bucketList: ['Meghalaya', 'Zanskar', 'Andaman'],
      verified: true
    },
    {
      fullName: 'Arjun Mehta',
      email: 'arjun@tripshare.in',
      phone: '9820112233',
      city: 'Delhi',
      password: defaultPasswordHash,
      bio: 'High-altitude motorbike tourer & landscape photographer. 14 Himalayan passes crossed and counting.',
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Roadtripper',
      interests: ['Mountains', 'Road Trips', 'Photography', 'Camping', 'Trekking'],
      budgetLevel: 'Moderate',
      adventureLevel: 'High',
      accommodationPref: 'Camps',
      transportPref: 'Self-Drive / Bikes',
      groupPreference: 'Small Group',
      destinationsVisited: ['Ladakh', 'Manali', 'Spiti Valley', 'Rajasthan'],
      bucketList: ['Zanskar', 'Tawang', 'Kashmir'],
      verified: true
    },
    {
      fullName: 'Riya Sharma',
      email: 'riya@tripshare.in',
      phone: '9833221100',
      city: 'Mumbai',
      password: defaultPasswordHash,
      bio: 'Solo female traveler & food explorer. Always in search of hidden cafes, coastal sunsets, and heritage alleys.',
      profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Solo Explorer',
      interests: ['Beaches', 'Food', 'Culture', 'Photography', 'Heritage'],
      budgetLevel: 'Moderate',
      adventureLevel: 'Moderate',
      accommodationPref: 'Hostels',
      transportPref: 'Public / Trains',
      groupPreference: 'Solo',
      destinationsVisited: ['Goa', 'Udaipur', 'Kochi', 'Pondicherry'],
      bucketList: ['Meghalaya', 'Varanasi', 'Hampi'],
      verified: true
    },
    {
      fullName: 'Vikram Sen',
      email: 'vikram@tripshare.in',
      phone: '9711884422',
      city: 'Bengaluru',
      password: defaultPasswordHash,
      bio: 'Tech lead by weekday, trail runner and mountaineer by weekend. Passionate about sustainable eco-tourism.',
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Adventure',
      interests: ['Mountains', 'Trekking', 'Wildlife', 'Camping', 'Backpacking'],
      budgetLevel: 'Comfort',
      adventureLevel: 'Extreme',
      accommodationPref: 'Homestays',
      transportPref: 'Shared Cabs',
      groupPreference: 'Small Group',
      destinationsVisited: ['Coorg', 'Wayanad', 'Himachal Pradesh', 'Sikkim'],
      bucketList: ['Ladakh', 'Spiti Valley', 'Valley of Flowers'],
      verified: true
    },
    {
      fullName: 'Ananya Iyer',
      email: 'ananya@tripshare.in',
      phone: '9845012345',
      city: 'Pune',
      password: defaultPasswordHash,
      bio: 'Architecture student documenting ancient stepwells, temple carvings, and indigenous artisan communities across India.',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Cultural',
      interests: ['Culture', 'Heritage', 'Spiritual', 'Photography', 'Food'],
      budgetLevel: 'Budget',
      adventureLevel: 'Moderate',
      accommodationPref: 'Homestays',
      transportPref: 'Public / Trains',
      groupPreference: 'Small Group',
      destinationsVisited: ['Jaipur', 'Varanasi', 'Madurai', 'Hampi'],
      bucketList: ['Kashmir', 'Khajuraho', 'Bhubaneswar'],
      verified: true
    },
    {
      fullName: 'Kabir Thapar',
      email: 'kabir@tripshare.in',
      phone: '9810054321',
      city: 'Chandigarh',
      password: defaultPasswordHash,
      bio: 'Lifelong backpacker. Love setting up camp under star-studded Himalayan skies and cooking over bonfire.',
      profileImage: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Backpacker',
      interests: ['Mountains', 'Backpacking', 'Camping', 'Trekking', 'Nightlife'],
      budgetLevel: 'Budget',
      adventureLevel: 'High',
      accommodationPref: 'Camps',
      transportPref: 'Public / Trains',
      groupPreference: 'Any',
      destinationsVisited: ['Manali', 'Kasol', 'Dharamshala', 'Rishikesh'],
      bucketList: ['Spiti Valley', 'Ladakh', 'Meghalaya'],
      verified: true
    },
    {
      fullName: 'Meera Nambiar',
      email: 'meera@tripshare.in',
      phone: '9847123987',
      city: 'Kochi',
      password: defaultPasswordHash,
      bio: 'Writer and marine enthusiast. Captivated by Kerala backwaters, Andaman reefs, and silent coastal coves.',
      profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Cultural',
      interests: ['Beaches', 'Culture', 'Wildlife', 'Food', 'Photography'],
      budgetLevel: 'Comfort',
      adventureLevel: 'Moderate',
      accommodationPref: 'Boutique Hotels',
      transportPref: 'Flights',
      groupPreference: 'Small Group',
      destinationsVisited: ['Kerala Backwaters', 'Goa', 'Andaman', 'Gokarna'],
      bucketList: ['Kashmir', 'Rajasthan', 'Ladakh'],
      verified: true
    },
    {
      fullName: 'Rohan Kapoor',
      email: 'rohan@tripshare.in',
      phone: '9928099112',
      city: 'Jaipur',
      password: defaultPasswordHash,
      bio: 'Desert safari explorer & vintage car restorer. Passionate about road-tripping through the Thar and Aravalis.',
      profileImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
      travelStyle: 'Roadtripper',
      interests: ['Road Trips', 'Heritage', 'Culture', 'Camping', 'Food'],
      budgetLevel: 'Moderate',
      adventureLevel: 'Moderate',
      accommodationPref: 'Homestays',
      transportPref: 'Self-Drive / Bikes',
      groupPreference: 'Small Group',
      destinationsVisited: ['Jaisalmer', 'Udaipur', 'Jodhpur', 'Pushkar'],
      bucketList: ['Spiti Valley', 'Ladakh', 'Meghalaya'],
      verified: true
    }
  ];

  // Demo users: a different strong random password each. Local dev: saved
  // (with the admin credentials) to the gitignored local file so the owner
  // can log in as them. Production: generated and discarded, so demo
  // accounts exist for content but cannot be logged into.
  const credentialLines = [
    `ADMIN_EMAIL=${admin.email}`,
    admin.generated || admin.reused
      ? `ADMIN_PASSWORD=${admin.password}`
      : 'ADMIN_PASSWORD=(from ADMIN_PASSWORD env var, not written here)',
    '',
    '# Demo seed users (random per seed run)'
  ];
  for (const user of users) {
    if (user.role === 'admin') continue;
    const demoPassword = generateStrongPassword();
    user.password = await bcrypt.hash(demoPassword, 10);
    credentialLines.push(`${user.email}  ${demoPassword}`);
  }
  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    const file = writeLocalCredentials(credentialLines);
    console.log(
      `[credentials] Admin + demo seed credentials written to ${file} (gitignored).`
    );
  } else {
    console.log(
      '[credentials] Demo user passwords generated and discarded (demo logins disabled; production/test seed).'
    );
  }

  return users;
}

module.exports = { getUsers };
