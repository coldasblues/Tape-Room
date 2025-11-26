/**
 * API Keys Routes
 * Handles secure storage and retrieval of user API keys
 */

const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const { encryptApiKey, decryptApiKey } = require('../database.cjs');
const { authMiddleware } = require('../middleware/auth.cjs');

const router = express.Router();
const db = new Database(path.join(__dirname, '..', '..', 'data', 'tapeloop.db'));

/**
 * GET /api/keys
 * Get all API keys for the authenticated user (decrypted)
 */
router.get('/', authMiddleware, (req, res) => {
  try {
    const userId = req.user.userId;

    const keys = db.prepare(`
      SELECT key_name, encrypted_key, iv, auth_tag
      FROM api_keys
      WHERE user_id = ?
    `).all(userId);

    // Decrypt keys
    const decryptedKeys = {};
    for (const key of keys) {
      try {
        decryptedKeys[key.key_name] = decryptApiKey(
          key.encrypted_key,
          key.iv,
          key.auth_tag
        );
      } catch (error) {
        console.error(`Failed to decrypt key ${key.key_name}:`, error);
        decryptedKeys[key.key_name] = '';
      }
    }

    res.json({ success: true, keys: decryptedKeys });
  } catch (error) {
    console.error('Get keys error:', error);
    res.status(500).json({ error: 'Failed to retrieve keys' });
  }
});

/**
 * POST /api/keys
 * Save or update an API key
 */
router.post('/', authMiddleware, (req, res) => {
  try {
    const userId = req.user.userId;
    const { keyName, keyValue } = req.body;

    if (!keyName || !keyValue) {
      return res.status(400).json({ error: 'keyName and keyValue are required' });
    }

    // Encrypt the key
    const { encrypted, iv, authTag } = encryptApiKey(keyValue);

    // Insert or update
    const existing = db.prepare('SELECT id FROM api_keys WHERE user_id = ? AND key_name = ?')
      .get(userId, keyName);

    if (existing) {
      // Update
      db.prepare(`
        UPDATE api_keys
        SET encrypted_key = ?, iv = ?, auth_tag = ?, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND key_name = ?
      `).run(encrypted, iv, authTag, userId, keyName);
    } else {
      // Insert
      db.prepare(`
        INSERT INTO api_keys (user_id, key_name, encrypted_key, iv, auth_tag)
        VALUES (?, ?, ?, ?, ?)
      `).run(userId, keyName, encrypted, iv, authTag);
    }

    res.json({ success: true, message: 'API key saved successfully' });
  } catch (error) {
    console.error('Save key error:', error);
    res.status(500).json({ error: 'Failed to save key' });
  }
});

/**
 * DELETE /api/keys/:keyName
 * Delete an API key
 */
router.delete('/:keyName', authMiddleware, (req, res) => {
  try {
    const userId = req.user.userId;
    const { keyName } = req.params;

    db.prepare('DELETE FROM api_keys WHERE user_id = ? AND key_name = ?')
      .run(userId, keyName);

    res.json({ success: true, message: 'API key deleted successfully' });
  } catch (error) {
    console.error('Delete key error:', error);
    res.status(500).json({ error: 'Failed to delete key' });
  }
});

module.exports = router;
