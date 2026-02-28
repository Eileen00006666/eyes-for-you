import 'package:flutter/material.dart';

/// Web-safe stub.
/// This avoids importing flutter_webrtc/dart_webrtc so Chrome builds succeed.
/// Replace with a real web camera implementation later if needed.
class CameraPreviewController {
  String? error =
      "Web build: camera preview is disabled because dart_webrtc is incompatible with this Flutter/Dart web toolchain.";

  bool get isReady => false;

  Future<void> start() async {
    // no-op
  }

  Widget buildView() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Text(
          error!,
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }

  void dispose() {}
}