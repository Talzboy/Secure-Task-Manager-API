const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback',
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Try to find user by googleId first
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          // Check if an account exists with the same email and link it
          const email =
            profile.emails && profile.emails[0] ? profile.emails[0].value : null;

          if (email) {
            user = await User.findOne({ email });
            if (user) {
              user.googleId = profile.id;
              await user.save({ validateBeforeSave: false });
            }
          }
        }

        // Create a brand-new user if none found
        if (!user) {
          const email =
            profile.emails && profile.emails[0] ? profile.emails[0].value : null;

          if (!email) {
            return done(new Error('No email returned from Google profile'), null);
          }

          user = await User.create({
            name: profile.displayName,
            email,
            googleId: profile.id,
          });
        }

        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }
  )
);
