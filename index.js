'use strict';

var getProto = require('get-proto');
var gOPD = require('gopd');
var hasOwn = require('hasown');
var isDataDescriptor = require('is-data-descriptor');
var isAccessorDescriptor = require('is-accessor-descriptor');

function isObject(val) {
	return val !== null && typeof val === 'object';
}

/*
 * Ordinary prototype chains are finite, but a Proxy's `getPrototypeOf` trap
 * can produce an endless one, so the walk has to stop somewhere.
 */
var MAX_DEPTH = 1e4;

/*
 * Returns null if the prototype can not be determined (a `getPrototypeOf` trap
 * or a `constructor` getter that throws, a missing constructor, etc.).
 * `constructor.prototype` is only a guess at the real prototype, so it is only
 * used in engines that provide no way to get the real one.
 */
function getPrototype(obj) {
	try {
		return getProto ? getProto(obj) : obj.constructor.prototype;
	} catch (e) {
		return null;
	}
}

module.exports = function isDescriptor(obj, key, checkProto) {
	if (!isObject(obj)) {
		return false;
	}

	var desc;
	if (arguments.length > 1) {
		var current = obj;
		for (var depth = 0; current && depth < MAX_DEPTH; depth += 1) {
			if (gOPD) {
				desc = gOPD(current, key);
				if (desc) {
					return isDescriptor(desc);
				}
			} else if (hasOwn(current, key)) {
				return true;
			}

			if (checkProto === false) {
				return false;
			}

			var proto = getPrototype(current);
			current = proto === current ? null : proto;
		}

		return false;
	}
	desc = obj;

	try {
		if (typeof desc.configurable !== 'boolean' || typeof desc.enumerable !== 'boolean') {
			return false;
		}

		return isDataDescriptor(desc) || isAccessorDescriptor(desc);
	} catch (e) {
		/*
		 * throwing getter on configurable/enumerable, or hostile Proxy trap:
		 * a value that throws on inspection is not a valid descriptor.
		 */
		return false;
	}
};
