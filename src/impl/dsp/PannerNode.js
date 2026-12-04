"use strict";

// Speed of sound in air at ~20 C, in meters per second. The propagation
// delay of a footstep is distance / SPEED_OF_SOUND seconds.
const SPEED_OF_SOUND = 343;

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @return {number}
 */
function clamp(value, min, max) {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

const PannerNodeDSP = {
  dspProcess() {
    const inputBus = this.inputs[0].bus;
    const outputBus = this.outputs[0].bus;
    const blockSize = this.blockSize;
    const sampleRate = this.sampleRate;

    const outputs = outputBus.getMutableData();
    const outputLeft = outputs[0];
    const outputRight = outputs[1];

    // The script feeds a mono click into the panner.
    const input = inputBus.getChannelData()[0];

    const x = this._positionX;
    const y = this._positionY;
    const z = this._positionZ;

    // ------------------------------------------------------------------
    // Distance: the node keeps its default "inverse" distance model with
    // refDistance = 1 and rolloffFactor = 1. Distances shorter than
    // refDistance are treated as refDistance so a source closer than one
    // meter does not get louder than the one-meter reference position.
    // ------------------------------------------------------------------
    const distance = Math.sqrt(x * x + y * y + z * z);
    const refDistance = this._refDistance;
    const rolloffFactor = this._rolloffFactor;

    let distanceGain;

    if (this._distanceModel === "linear") {
      distanceGain = 1 - rolloffFactor *
        (distance - refDistance) / (this._maxDistance - refDistance);
      distanceGain = clamp(distanceGain, 0, 1);
    } else if (this._distanceModel === "exponential") {
      distanceGain = Math.pow(refDistance / Math.max(distance, 1e-6), rolloffFactor);
    } else {
      // inverse (default)
      const effectiveDistance = Math.max(distance, refDistance);
      distanceGain = refDistance /
        (refDistance + rolloffFactor * (effectiveDistance - refDistance));
    }

    // The default cone is innerAngle = outerAngle = 360 degrees, so the
    // source is always inside the cone and the cone gain is unity.
    const coneGain = 1;

    // ------------------------------------------------------------------
    // Panning: default "equalpower" model. The default listener is at the
    // origin, faces -Z and has +X on its right, so the azimuth of a source
    // is atan2(x, -z): 0 = straight ahead, positive = right. The azimuth
    // is mapped onto the same equal-power curve as StereoPannerNode.
    // ------------------------------------------------------------------
    const azimuth = Math.atan2(x, -z);

    let panGainLeft;
    let panGainRight;

    if (x === 0) {
      // Exactly on the listener's center line: share one coefficient so
      // the left and right rendered rows are bit-for-bit identical.
      panGainLeft = Math.SQRT1_2;
      panGainRight = Math.SQRT1_2;
    } else {
      const pan = clamp(azimuth / (Math.PI / 2), -1, 1);
      const panRadian = (pan * 0.5 + 0.5) * (Math.PI * 0.5);
      panGainLeft = Math.cos(panRadian);
      panGainRight = Math.sin(panRadian);
    }

    const gainLeft = distanceGain * coneGain * panGainLeft;
    const gainRight = distanceGain * coneGain * panGainRight;

    // ------------------------------------------------------------------
    // Propagation delay: the footstep reaches the ears after
    // distance / SPEED_OF_SOUND seconds. Expressed in samples this is
    // usually fractional; the delay line below interpolates linearly so
    // a single sample impulse is split across the two neighboring samples.
    // A small ring buffer keeps the delay correct across render blocks.
    // ------------------------------------------------------------------
    const delaySamples = distance * sampleRate / SPEED_OF_SOUND;
    const requiredRingLength = Math.ceil(delaySamples) + blockSize + 2;

    if (!this._spatialRing || this._spatialRingLength < requiredRingLength) {
      this._spatialRing = new Float32Array(requiredRingLength);
      this._spatialRingLength = requiredRingLength;
      this._spatialFrame = 0;
    }

    const ring = this._spatialRing;
    const ringLength = ring.length;
    const baseFrame = this._spatialFrame || 0;

    // Write the current input block into the ring before reading delayed
    // samples from it (same ordering as the engine's DelayNode kernel).
    for (let i = 0; i < blockSize; i++) {
      ring[(baseFrame + i) % ringLength] = input[i] || 0;
    }

    for (let i = 0; i < blockSize; i++) {
      const frame = baseFrame + i;
      const readPosition = frame - delaySamples;
      const index0 = Math.floor(readPosition);
      const fraction = readPosition - index0;

      let ringIndex0 = index0 % ringLength;
      if (ringIndex0 < 0) {
        ringIndex0 += ringLength;
      }
      let ringIndex1 = (index0 + 1) % ringLength;
      if (ringIndex1 < 0) {
        ringIndex1 += ringLength;
      }

      const delayedSample = ring[ringIndex0] +
        fraction * (ring[ringIndex1] - ring[ringIndex0]);

      outputLeft[i] = delayedSample * gainLeft;
      outputRight[i] = delayedSample * gainRight;
    }

    this._spatialFrame = baseFrame + blockSize;
  }
};

module.exports = PannerNodeDSP;
