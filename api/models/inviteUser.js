const mongoose = require('mongoose');
const { getRandomValues } = require('@librechat/api');
const { logger, hashToken } = require('@librechat/data-schemas');
const { createToken, findToken, updateToken, deleteTokens } = require('~/models');

/**
 * @module inviteUser
 * @description This module provides functions to create and get user invites
 */

/**
 * @function createInvite
 * @description This function creates a new user invite
 * @param {string} email - The email of the user to invite
 * @returns {Promise<Object>} A promise that resolves to the saved invite document
 * @throws {Error} If there is an error creating the invite
 */
const createInvite = async (email) => {
  try {
    const token = await getRandomValues(32);
    const hash = await hashToken(token);
    const encodedToken = encodeURIComponent(token);

    const fakeUserId = new mongoose.Types.ObjectId();

    await createToken({
      userId: fakeUserId,
      email,
      token: hash,
      createdAt: Date.now(),
      expiresIn: 604800,
    });

    return encodedToken;
  } catch (error) {
    logger.error('[createInvite] Error creating invite', error);
    return { message: 'Error creating invite' };
  }
};

/**
 * Create a group invite with metadata
 * @param {Object} args
 * @param {string[]} args.groupIds - array of Group ObjectId strings
 * @param {boolean} [args.autoApprove=false] - auto-approve on use
 * @param {number} [args.maxUses] - number of times the invite can be used
 * @param {number} [args.expiresIn=604800] - seconds to expire
 * @param {string} [args.email] - optional email binding
 */
const createGroupInvite = async ({
  groupIds,
  autoApprove = false,
  maxUses,
  expiresIn = 604800,
  email,
}) => {
  try {
    const token = await getRandomValues(32);
    const hash = await hashToken(token);
    const encodedToken = encodeURIComponent(token);

    const fakeUserId = new mongoose.Types.ObjectId();
    /** @type {Record<string, any>} */
    const metadata = new Map();
    metadata.set('groupIds', Array.isArray(groupIds) ? groupIds : []);
    metadata.set('autoApprove', !!autoApprove);
    if (typeof maxUses === 'number') metadata.set('maxUses', maxUses);

    await createToken({
      userId: fakeUserId,
      email,
      token: hash,
      createdAt: Date.now(),
      expiresIn,
      metadata,
    });

    return encodedToken;
  } catch (error) {
    logger.error('[createGroupInvite] Error creating invite', error);
    return { message: 'Error creating invite' };
  }
};

/**
 * @function getInvite
 * @description This function retrieves a user invite
 * @param {string} encodedToken - The token of the invite to retrieve
 * @param {string} email - The email of the user to validate
 * @returns {Promise<Object>} A promise that resolves to the retrieved invite document
 * @throws {Error} If there is an error retrieving the invite, if the invite does not exist, or if the email does not match
 */
const getInvite = async (encodedToken, email) => {
  try {
    const token = decodeURIComponent(encodedToken);
    const hash = await hashToken(token);
    const invite = await findToken({ token: hash, email });

    if (!invite) {
      throw new Error('Invite not found or email does not match');
    }

    return invite;
  } catch (error) {
    logger.error('[getInvite] Error getting invite:', error);
    return { error: true, message: error.message };
  }
};

/**
 * Get invite metadata without consuming
 */
const getInviteMeta = async (encodedToken) => {
  try {
    const token = decodeURIComponent(encodedToken);
    const hash = await hashToken(token);
    const invite = await findToken({ token: hash });
    if (!invite) return { error: true, message: 'Invite not found' };
    const md = invite.metadata || {};
    return {
      error: false,
      groupIds: Array.from(md?.groupIds ?? []),
      autoApprove: !!md?.autoApprove,
      maxUses: md?.maxUses,
      email: invite.email,
      expiresAt: invite.expiresAt,
    };
  } catch (error) {
    logger.error('[getInviteMeta] Error getting invite meta:', error);
    return { error: true, message: error.message };
  }
};

/**
 * Consume invite: decrement maxUses if present, otherwise delete
 */
const consumeInvite = async (invite) => {
  try {
    const md = invite.metadata || {};
    const hasMaxUses = typeof md?.maxUses === 'number';
    if (!hasMaxUses) {
      await deleteTokens({ token: invite.token });
      return { ok: true };
    }
    const newUses = Math.max(0, (md.maxUses || 0) - 1);
    await updateToken({ token: invite.token }, { metadata: new Map([['maxUses', newUses]]) });
    return { ok: true, remaining: newUses };
  } catch (error) {
    logger.error('[consumeInvite] Error consuming invite:', error);
    return { ok: false };
  }
};

/**
 * Consume invite by token string
 */
const consumeInviteByToken = async (encodedToken) => {
  try {
    const raw = decodeURIComponent(encodedToken);
    const hash = await hashToken(raw);
    const invite = await findToken({ token: hash });
    if (!invite) return { ok: false };
    return await consumeInvite(invite);
  } catch (error) {
    logger.error('[consumeInviteByToken] Error consuming invite by token:', error);
    return { ok: false };
  }
};

module.exports = {
  createInvite,
  createGroupInvite,
  getInvite,
  getInviteMeta,
  consumeInvite,
  consumeInviteByToken,
};
