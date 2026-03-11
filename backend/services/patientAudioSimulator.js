const Patient = require('../models/Patient');
const { getIO } = require('../socket');
const mlModelService = require('./mlModelService');

class PatientAudioSimulator {
  constructor() {
    this.activeSimulations = new Map(); // patientId -> simulation state
    this.audioProfiles = new Map(); // patientId -> audio profile
  }

  async startSimulation(patientId, hospitalId) {
    if (this.activeSimulations.has(patientId)) {
      console.log(`⚠️ Simulation already running for patient ${patientId}`);
      return { success: false, message: 'Simulation already running' };
    }

    try {
      // Get patient from database
      const patient = await Patient.findById(patientId);
      if (!patient) {
        throw new Error('Patient not found');
      }

      // Get audio profile (default to 'calm')
      const audioProfile = this.audioProfiles.get(patientId) || 'calm';
      const audioFilePath = mlModelService.getAudioProfilePath(audioProfile);

      // Initialize simulation state
      const simulationState = {
        patientId,
        hospitalId,
        audioProfile,
        audioFilePath,
        chunkIndex: 0,
        isRunning: true,
        intervalId: null
      };

      this.activeSimulations.set(patientId, simulationState);

      console.log(`🎵 Starting audio simulation for patient ${patientId} with profile: ${audioProfile}`);

      // Start the simulation loop
      this.runSimulationLoop(simulationState);

      return { success: true, message: 'Simulation started successfully' };
    } catch (error) {
      console.error(`❌ Failed to start simulation for patient ${patientId}:`, error);
      return { success: false, message: error.message };
    }
  }

  async stopSimulation(patientId) {
    const simulationState = this.activeSimulations.get(patientId);
    
    if (!simulationState) {
      return { success: false, message: 'No active simulation found' };
    }

    // Stop the simulation
    simulationState.isRunning = false;
    if (simulationState.intervalId) {
      clearInterval(simulationState.intervalId);
    }

    // Remove from active simulations
    this.activeSimulations.delete(patientId);

    console.log(`🛑 Stopped simulation for patient ${patientId}`);

    return { success: true, message: 'Simulation stopped successfully' };
  }

  async assignAudioProfile(patientId, profile) {
    const validProfiles = ['calm', 'distress', 'severe'];
    
    if (!validProfiles.includes(profile)) {
      return { success: false, message: 'Invalid audio profile' };
    }

    this.audioProfiles.set(patientId, profile);

    // If simulation is running, restart with new profile
    if (this.activeSimulations.has(patientId)) {
      const simulationState = this.activeSimulations.get(patientId);
      await this.stopSimulation(patientId);
      await this.startSimulation(patientId, simulationState.hospitalId);
    }

    console.log(`🎯 Assigned audio profile '${profile}' to patient ${patientId}`);

    return { success: true, message: `Audio profile set to ${profile}` };
  }

  async runSimulationLoop(simulationState) {
    const { patientId, hospitalId, audioFilePath } = simulationState;

    const processNextChunk = async () => {
      if (!simulationState.isRunning) {
        return;
      }

      try {
        // Process audio chunk with ML model
        const mlResult = await mlModelService.processAudioChunk(
          audioFilePath, 
          simulationState.chunkIndex
        );

        if (mlResult.error) {
          console.error(`❌ ML processing error for patient ${patientId}:`, mlResult.error);
          // Continue with default values
          mlResult.emotion = 'Normal';
          mlResult.severity = 'Normal';
        }

        // Map ML output to database enums
        const healthStatus = this.mapSeverityToHealthStatus(mlResult.severity);
        const emotionStatus = this.mapEmotionToEmotionStatus(mlResult.emotion);

        // Update patient in database
        await Patient.findByIdAndUpdate(patientId, {
          healthStatus,
          emotionStatus
        });

        // Emit socket event
        getIO().emit('patient-status-updated', {
          patientId,
          healthStatus,
          emotionStatus,
          timestamp: new Date().toISOString(),
          hospitalId
        });

        console.log(`📊 Patient ${patientId} - Health: ${healthStatus}, Emotion: ${emotionStatus} (Confidence: ${mlResult.confidence?.toFixed(2) || 'N/A'})`);

        // Move to next chunk
        simulationState.chunkIndex++;

        // Check if we have more chunks or should restart
        if (!mlResult.hasMoreChunks) {
          // Restart from beginning for continuous simulation
          simulationState.chunkIndex = 0;
        }

        // Schedule next chunk processing (1.5 second intervals for realistic timing)
        if (simulationState.isRunning) {
          setTimeout(processNextChunk, 1500);
        }

      } catch (error) {
        console.error(`❌ Error processing chunk for patient ${patientId}:`, error);
        
        // Continue simulation with default values on error
        if (simulationState.isRunning) {
          setTimeout(processNextChunk, 1500);
        }
      }
    };

    // Start the first chunk processing
    processNextChunk();
  }

  mapSeverityToHealthStatus(severity) {
    const mapping = {
      'Normal': 'Normal',
      'Critical': 'Critical'
    };
    return mapping[severity] || 'Stable';
  }

  mapEmotionToEmotionStatus(emotion) {
    const mapping = {
      'Normal': 'Normal',
      'Cry': 'Cry',
      'Help': 'Help',
      'Anxious': 'Anxious'
    };
    return mapping[emotion] || 'Normal';
  }

  getActiveSimulations() {
    return Array.from(this.activeSimulations.keys());
  }

  isSimulationActive(patientId) {
    return this.activeSimulations.has(patientId);
  }

  getSimulationStatus(patientId) {
    const simulation = this.activeSimulations.get(patientId);
    if (!simulation) {
      return { active: false };
    }

    return {
      active: true,
      audioProfile: simulation.audioProfile,
      chunkIndex: simulation.chunkIndex
    };
  }
}

module.exports = new PatientAudioSimulator();