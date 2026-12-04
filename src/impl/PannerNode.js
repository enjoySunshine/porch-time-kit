"use strict";

const BasePannerNode = require("./BasePannerNode");
const PannerNodeDSP = require("./dsp/PannerNode");
const { toNumber } = require("../utils");

class PannerNode extends BasePannerNode {
  /**
   * @param {AudioContext} context
   * @param {object}       opts
   */
  constructor(context, opts) {
    super(context, opts);

    // Source position in the listener coordinate system. The default
    // AudioListener sits at (0, 0, 0), faces -Z and has +X to its right.
    this._positionX = 0;
    this._positionY = 0;
    this._positionZ = 0;

    // Cone orientation of the panner itself (default: facing -Z).
    this._orientationX = 0;
    this._orientationY = 0;
    this._orientationZ = -1;

    this._velocityX = 0;
    this._velocityY = 0;
    this._velocityZ = 0;
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setPosition(x, y, z) {
    this._positionX = toNumber(x);
    this._positionY = toNumber(y);
    this._positionZ = toNumber(z);
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setOrientation(x, y, z) {
    this._orientationX = toNumber(x);
    this._orientationY = toNumber(y);
    this._orientationZ = toNumber(z);
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setVelocity(x, y, z) {
    this._velocityX = toNumber(x);
    this._velocityY = toNumber(y);
    this._velocityZ = toNumber(z);
  }
}

Object.assign(PannerNode.prototype, PannerNodeDSP);

module.exports = PannerNode;
