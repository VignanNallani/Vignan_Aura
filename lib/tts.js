import fetch from 'node-fetch';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info'
});

/**
 * Streams speech audio from ElevenLabs TTS API
 * @param {string} text - Text to convert to speech
 * @param {string} voiceId - ElevenLabs voice ID
 * @returns {Promise<Readable>} Node.js readable stream of audio chunks
 */
export async function streamSpeech(text, voiceId = '21m00Tcm4TlvDq8ikWAM') {
  // Validate ElevenLabs API key
  if (!process.env.ELEVENLABS_API_KEY) {
    const error = new Error('ElevenLabs API key not configured');
    error.code = 'TTS_NOT_CONFIGURED';
    throw error;
  }

  // Validate inputs
  if (!text || typeof text !== 'string') {
    throw new Error('Text must be a non-empty string');
  }

  if (text.length > 500) {
    throw new Error('Text too long. Maximum 500 characters allowed.');
  }

  if (!voiceId || typeof voiceId !== 'string') {
    throw new Error('Voice ID must be a non-empty string');
  }

  const startTime = Date.now();
  
  try {
    logger.info({ 
      voiceId, 
      textLength: text.length,
      textPreview: text.substring(0, 50) + (text.length > 50 ? '...' : '')
    }, 'ElevenLabs TTS: Starting speech synthesis');

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, {
      method: 'POST',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify({
        text: text.trim(),
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.75,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true,
        },
        output_format: 'mp3_22050_32',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `ElevenLabs API error: ${response.status} ${response.statusText}`;
      
      // Handle specific error cases
      if (response.status === 401) {
        errorMessage = 'ElevenLabs API key is invalid or expired';
      } else if (response.status === 429) {
        errorMessage = 'ElevenLabs API rate limit exceeded. Please try again later.';
      } else if (response.status === 404) {
        errorMessage = 'ElevenLabs voice ID not found';
      } else if (response.status === 400) {
        errorMessage = 'ElevenLabs API: Bad request. Check your input parameters.';
      }

      logger.error({ 
        status: response.status,
        statusText: response.statusText,
        errorText,
        voiceId 
      }, 'ElevenLabs TTS: API error');

      const error = new Error(errorMessage);
      error.status = response.status;
      error.code = 'ELEVENLABS_API_ERROR';
      throw error;
    }

    // Create readable stream from response body
    const { Readable } = await import('stream');
    const stream = Readable.from(response.body);

    // Log first chunk latency
    let firstChunkReceived = false;
    const originalPush = stream.push.bind(stream);
    
    stream.push = function(chunk) {
      if (!firstChunkReceived && chunk) {
        const latency = Date.now() - startTime;
        logger.info({ 
          latency,
          voiceId,
          chunkSize: chunk.length 
        }, 'ElevenLabs TTS: First audio chunk received');
        firstChunkReceived = true;
      }
      return originalPush(chunk);
    };

    logger.info({ 
      voiceId, 
      textLength: text.length,
      totalTime: Date.now() - startTime
    }, 'ElevenLabs TTS: Speech synthesis completed');

    return stream;

  } catch (error) {
    logger.error({ 
      error: error.message,
      code: error.code,
      voiceId,
      textLength: text.length 
    }, 'ElevenLabs TTS: Stream creation failed');

    // Re-throw with consistent error format
    if (error.code === 'TTS_NOT_CONFIGURED') {
      throw error;
    }

    const wrappedError = new Error(`TTS service unavailable: ${error.message}`);
    wrappedError.code = error.code || 'TTS_STREAM_ERROR';
    wrappedError.originalError = error;
    throw wrappedError;
  }
}

/**
 * Get available ElevenLabs voices
 * @returns {Promise<Array>} Array of voice objects
 */
export async function getVoices() {
  if (!process.env.ELEVENLABS_API_KEY) {
    const error = new Error('ElevenLabs API key not configured');
    error.code = 'TTS_NOT_CONFIGURED';
    throw error;
  }

  try {
    const response = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch voices: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.voices || [];

  } catch (error) {
    logger.error({ error: error.message }, 'ElevenLabs TTS: Failed to fetch voices');
    throw error;
  }
}

/**
 * Validate ElevenLabs voice ID
 * @param {string} voiceId - Voice ID to validate
 * @returns {Promise<boolean>} True if voice is valid
 */
export async function validateVoice(voiceId) {
  try {
    const voices = await getVoices();
    return voices.some(voice => voice.voice_id === voiceId);
  } catch (error) {
    logger.warn({ error: error.message, voiceId }, 'ElevenLabs TTS: Voice validation failed');
    return false;
  }
}
