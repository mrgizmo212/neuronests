const appleLogin = require('./appleStrategy');
const passportLogin = require('./localStrategy');
const googleLogin = require('./googleStrategy');
const githubLogin = require('./githubStrategy');
const discordLogin = require('./discordStrategy');
const facebookLogin = require('./facebookStrategy');
const jwtLogin = require('./jwtStrategy');
const ldapLogin = require('./ldapStrategy');
const { setupSaml } = require('./samlStrategy');

// Lazily require OpenID-related strategies only when configured to avoid
// triggering ESM-only module errors for unused OpenID dependencies.
let setupOpenId;
let getOpenIdConfig;
let openIdJwtLogin;

const isOpenIdConfigured = Boolean(
  process.env.OPENID_CLIENT_ID &&
    process.env.OPENID_CLIENT_SECRET &&
    process.env.OPENID_ISSUER &&
    process.env.OPENID_SCOPE &&
    process.env.OPENID_SESSION_SECRET,
);

if (isOpenIdConfigured) {
  // These requires are deferred so that environments without OpenID do not load ESM modules
  ({ setupOpenId, getOpenIdConfig } = require('./openidStrategy'));
  openIdJwtLogin = require('./openIdJwtStrategy');
}

module.exports = {
  appleLogin,
  passportLogin,
  googleLogin,
  githubLogin,
  discordLogin,
  jwtLogin,
  facebookLogin,
  // These may be undefined when OpenID is not configured; callers guard by env
  setupOpenId,
  getOpenIdConfig,
  ldapLogin,
  setupSaml,
  openIdJwtLogin,
};
