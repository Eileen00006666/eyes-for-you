import 'dart:typed_data';
import 'package:camera/camera.dart';
import 'package:flutter/material.dart';

class WebCameraView extends StatefulWidget {
  const WebCameraView({super.key, required this.onCapture});
  final void Function(Uint8List bytes) onCapture;

  @override
  State<WebCameraView> createState() => _WebCameraViewState();
}

class _WebCameraViewState extends State<WebCameraView> {
  CameraController? _controller;
  bool _starting = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      final cams = await availableCameras();
      final cam = cams.isNotEmpty ? cams.first : null;
      if (cam == null) {
        setState(() => _error = "No camera found");
        return;
      }

      final c = CameraController(
        cam,
        ResolutionPreset.medium,
        enableAudio: false,
      );
      await c.initialize();

      setState(() {
        _controller = c;
        _starting = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _starting = false;
      });
    }
  }

  Future<void> _capture() async {
    final c = _controller;
    if (c == null || !c.value.isInitialized) return;

    final file = await c.takePicture();
    final bytes = await file.readAsBytes();
    widget.onCapture(Uint8List.fromList(bytes));
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_starting) return const Center(child: CircularProgressIndicator());
    if (_error != null) return Center(child: Text(_error!));

    return Stack(
      children: [
        CameraPreview(_controller!),
        Positioned(
          right: 16,
          bottom: 16,
          child: FloatingActionButton(
            onPressed: _capture,
            child: const Icon(Icons.camera_alt),
          ),
        )
      ],
    );
  }
}