import 'package:speech_to_text/speech_to_text.dart';

class SpeechVoiceInput {
  SpeechVoiceInput._();
  static final SpeechVoiceInput instance = SpeechVoiceInput._();

  final SpeechToText _stt = SpeechToText();

  bool _recording = false;
  String _lastText = '';
  String? _lastErrorMsg;

  bool get isRecording => _recording;

  Future<void> start() async {
    _lastText = '';
    _lastErrorMsg = null;

    final ok = await _stt.initialize(
      onError: (e) {
        // 兼容不同版本：尽量拿到 errorMsg
        try {
          _lastErrorMsg = (e as dynamic).errorMsg?.toString();
        } catch (_) {
          _lastErrorMsg = e.toString();
        }
      },
      onStatus: (s) {},
    );

    if (!ok) {
      throw Exception('Speech recognition not available on this device.');
    }

    final hasPerm = await _stt.hasPermission;
    if (!hasPerm) {
      throw Exception('Microphone permission not granted.');
    }

    _recording = true;

    await _stt.listen(
      onResult: (result) => _lastText = result.recognizedWords,
      listenMode: ListenMode.dictation,
      partialResults: true,
      cancelOnError: true,
    );

    // 某些机型会 initialize 成功但 listen 立即报 RecognitionNotAvailable
    if (_lastErrorMsg != null) {
      final msg = _lastErrorMsg!.toLowerCase();
      if (msg.contains('recognitionnotavailable') ||
          msg.contains('recognition not available') ||
          msg.contains('not available')) {
        throw Exception(
            'Speech recognition not available (missing engine/service).');
      }
    }
  }

  Future<String> stopAndGetText() async {
    if (_recording) {
      await _stt.stop();
    }
    _recording = false;
    return _lastText.trim();
  }

  void dispose() {
    _stt.cancel();
  }
}
