import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';

/// Camera preview backed by flutter_webrtc (works on mobile/desktop).
class CameraPreviewController {
  final RTCVideoRenderer _renderer = RTCVideoRenderer();
  MediaStream? _stream;

  String? error;

  bool get isReady => _renderer.srcObject != null && error == null;

  Future<void> start() async {
    try {
      await _renderer.initialize();

      final constraints = <String, dynamic>{
        'audio': false,
        'video': <String, dynamic>{
          'facingMode': 'environment',
          'width': {'ideal': 1280},
          'height': {'ideal': 720},
          'frameRate': {'ideal': 30},
        },
      };

      final stream = await navigator.mediaDevices.getUserMedia(constraints);
      _stream = stream;
      _renderer.srcObject = stream;
    } catch (e) {
      error = e.toString();
    }
  }

  Widget buildView() {
    if (error != null) {
      return Center(
        child: Text(
          "Camera error:\n$error",
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w700,
          ),
        ),
      );
    }
    if (_renderer.srcObject == null) {
      return const Center(child: CircularProgressIndicator());
    }
    return RTCVideoView(
      _renderer,
      objectFit: RTCVideoViewObjectFit.RTCVideoViewObjectFitCover,
    );
  }

  void dispose() {
    _renderer.srcObject = null;
    _renderer.dispose();
    _stream?.getTracks().forEach((t) => t.stop());
    _stream?.dispose();
    _stream = null;
  }
}
