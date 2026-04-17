import fs from 'fs/promises';
import path from 'path';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info'
});

const SETTINGS_FILE = path.join(process.cwd(), 'data', 'user_settings.json');

// Default settings
const DEFAULT_SETTINGS = {
  voice: {
    preferredVoice: '21m00Tcm4TlvDq8ikWAM', // Rachel
    speechRate: 1.0,
    speechPitch: 1.0,
    speechVolume: 1.0,
    enableTTSEnhancements: true,
    autoPlayResponses: true,
    showSpeakingIndicator: true
  },
  transcription: {
    preferredMode: 'whisper', // 'whisper' or 'webspeech'
    autoSubmit: true,
    silenceTimeout: 1500, // milliseconds
    language: 'en',
    enableLiveTranscript: true
  },
  ui: {
    theme: 'dark', // 'dark', 'light', 'auto'
    compactMode: false,
    showTimestamps: true,
    messageHistory: true,
    animationsEnabled: true
  },
  behavior: {
    rememberConversations: true,
    maxHistoryItems: 100,
    enableMemory: true,
    enableNotes: true,
    autoSave: true
  }
};

/**
 * Load user settings from file
 */
export async function loadSettings() {
  try {
    const data = await fs.readFile(SETTINGS_FILE, 'utf8');
    const settings = JSON.parse(data);
    
    // Merge with defaults to handle new settings
    const mergedSettings = mergeSettings(DEFAULT_SETTINGS, settings);
    
    logger.info({ settings: mergedSettings }, 'Settings loaded');
    return mergedSettings;
    
  } catch (error) {
    if (error.code === 'ENOENT') {
      // File doesn't exist, create with defaults
      await saveSettings(DEFAULT_SETTINGS);
      logger.info('Settings file created with defaults');
      return DEFAULT_SETTINGS;
    }
    
    logger.error({ error: error.message }, 'Failed to load settings');
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save user settings to file
 */
export async function saveSettings(settings) {
  try {
    // Ensure data directory exists
    const dataDir = path.dirname(SETTINGS_FILE);
    await fs.mkdir(dataDir, { recursive: true });
    
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
    logger.info({ settings }, 'Settings saved');
    return true;
    
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to save settings');
    return false;
  }
}

/**
 * Update specific setting
 */
export async function updateSetting(category, key, value) {
  try {
    const settings = await loadSettings();
    
    if (!settings[category]) {
      settings[category] = {};
    }
    
    settings[category][key] = value;
    
    const success = await saveSettings(settings);
    
    if (success) {
      logger.info({ category, key, value }, 'Setting updated');
    }
    
    return success;
    
  } catch (error) {
    logger.error({ error: error.message, category, key }, 'Failed to update setting');
    return false;
  }
}

/**
 * Get specific setting
 */
export async function getSetting(category, key) {
  try {
    const settings = await loadSettings();
    return settings[category]?.[key] || DEFAULT_SETTINGS[category]?.[key];
    
  } catch (error) {
    logger.error({ error: error.message, category, key }, 'Failed to get setting');
    return DEFAULT_SETTINGS[category]?.[key];
  }
}

/**
 * Reset settings to defaults
 */
export async function resetSettings() {
  try {
    const success = await saveSettings(DEFAULT_SETTINGS);
    
    if (success) {
      logger.info('Settings reset to defaults');
    }
    
    return success;
    
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to reset settings');
    return false;
  }
}

/**
 * Merge settings with defaults
 */
function mergeSettings(defaults, user) {
  const merged = JSON.parse(JSON.stringify(defaults)); // Deep clone
  
  for (const category in user) {
    if (!merged[category]) {
      merged[category] = {};
    }
    
    for (const key in user[category]) {
      merged[category][key] = user[category][key];
    }
  }
  
  return merged;
}

/**
 * Get available ElevenLabs voices
 */
export async function getAvailableVoices() {
  try {
    const voices = [
      {
        id: '21m00Tcm4TlvDq8ikWAM',
        name: 'Rachel',
        description: 'Natural female voice, warm and friendly',
        language: 'en-US',
        gender: 'female',
        age: 'adult'
      },
      {
        id: 'pNInz6obpgDQG0F8JOh',
        name: 'Adam',
        description: 'Deep male voice, calm and professional',
        language: 'en-US',
        gender: 'male',
        age: 'adult'
      },
      {
        id: 'yoZ06aMxZSU28WfxUMpW',
        name: 'Sam',
        description: 'Young male voice, energetic and clear',
        language: 'en-US',
        gender: 'male',
        age: 'young'
      },
      {
        id: 'EXAVITGu4V4RE3s2VFcW',
        name: 'Bella',
        description: 'Warm female voice, gentle and caring',
        language: 'en-US',
        gender: 'female',
        age: 'adult'
      },
      {
        id: 'AZnzlk1XvdvUeBn1ldCuLkKG1',
        name: 'Elli',
        description: 'Soft female voice, friendly and approachable',
        language: 'en-US',
        gender: 'female',
        age: 'adult'
      },
      {
        id: 'MF3mGyEZty1yIluXpdr',
        name: 'Josh',
        description: 'Confident male voice, clear and authoritative',
        language: 'en-US',
        gender: 'male',
        age: 'adult'
      },
      {
        id: 'TxGEqnHWrfWFTFk977Ma',
        name: 'Arnold',
        description: 'Deep male voice, bold and commanding',
        language: 'en-US',
        gender: 'male',
        age: 'adult'
      },
      {
        id: 'VR6AewLIigXW7nX01hO',
        name: 'Drew',
        description: 'Casual male voice, friendly and relaxed',
        language: 'en-US',
        gender: 'male',
        age: 'adult'
      }
    ];
    
    return voices;
    
  } catch (error) {
    logger.error({ error: error.message }, 'Failed to get available voices');
    return [];
  }
}

/**
 * Validate voice settings
 */
export function validateVoiceSettings(settings) {
  const errors = [];
  
  if (settings.voice) {
    if (settings.voice.speechRate < 0.25 || settings.voice.speechRate > 4.0) {
      errors.push('Speech rate must be between 0.25 and 4.0');
    }
    
    if (settings.voice.speechPitch < 0.5 || settings.voice.speechPitch > 2.0) {
      errors.push('Speech pitch must be between 0.5 and 2.0');
    }
    
    if (settings.voice.speechVolume < 0 || settings.voice.speechVolume > 1.0) {
      errors.push('Speech volume must be between 0 and 1.0');
    }
    
    if (settings.voice.silenceTimeout < 500 || settings.voice.silenceTimeout > 5000) {
      errors.push('Silence timeout must be between 500 and 5000ms');
    }
  }
  
  return errors;
}
