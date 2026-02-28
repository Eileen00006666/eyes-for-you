import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'screens/role_selection_page.dart';
import 'screens/user_login_page.dart';
import 'screens/volunteer_login_page.dart';
import 'screens/volunteer_home_page.dart';
import 'screens/user_home_page.dart';

import 'services/env_analyzer.dart';

const String geminiApiKey = "AIzaSyCI1jP1wVYoP1II60kU1VtKXNVFRevYjXs";

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Voice.init();
  runApp(const FindWithMeApp());
}

class FindWithMeApp extends StatelessWidget {
  const FindWithMeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'FindWithMe',
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFEAF3FF),
        textTheme: const TextTheme(
          headlineSmall: TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
          titleLarge: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
          bodyMedium: TextStyle(fontSize: 14),
        ),
      ),
      initialRoute: RoleSelectionPage.route,
      routes: {
        RoleSelectionPage.route: (_) => const RoleSelectionPage(),
        UserLoginPage.route: (_) => const UserLoginPage(),
        VolunteerLoginPage.route: (_) => const VolunteerLoginPage(),
        VolunteerHomePage.route: (_) => const VolunteerHomePage(),
        UserHomePage.route: (_) => const UserHomePage(),
        Routes.env: (_) => const EnvironmentAnalysisScreen(),
        Routes.voiceInput: (_) => const VoiceNavInputScreen(),
        Routes.voiceStep: (_) => const VoiceNavStepScreen(),
        Routes.voiceDone: (_) => const VoiceNavDoneScreen(),
        Routes.helpInput: (_) => const RequestHelpInputScreen(),
        Routes.helpWaiting: (_) => const RequestHelpWaitingScreen(),
      },
    );
  }
}

class Routes {
  static const env = '/env';
  static const voiceInput = '/voice-input';
  static const voiceStep = '/voice-step';
  static const voiceDone = '/voice-done';
  static const helpInput = '/help-input';
  static const helpWaiting = '/help-waiting';
}

/// ---------- Shared UI helpers ----------

class AppShell extends StatelessWidget {
  final String sectionTitle;
  final String sectionSubtitle;
  final Widget child;
  final bool showBack;

  const AppShell({
    super.key,
    required this.sectionTitle,
    required this.sectionSubtitle,
    required this.child,
    this.showBack = true,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
              child: Row(
                children: [
                  if (showBack)
                    TextButton(
                      onPressed: () => Navigator.maybePop(context),
                      child: const Text("Back"),
                    )
                  else
                    const SizedBox(width: 70),
                  const Spacer(),
                  const _HeaderBrand(),
                  const Spacer(),
                  const SizedBox(width: 70),
                ],
              ),
            ),
            Text(sectionTitle, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 4),
            Text(
              sectionSubtitle,
              style: Theme.of(context)
                  .textTheme
                  .bodyMedium
                  ?.copyWith(color: Colors.black54),
            ),
            const SizedBox(height: 10),
            Expanded(child: child),
          ],
        ),
      ),
    );
  }
}

class _HeaderBrand extends StatelessWidget {
  const _HeaderBrand();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          "FindWithMe",
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                color: const Color(0xFF1D2B7D),
                letterSpacing: 0.2,
              ),
        ),
        const SizedBox(height: 2),
        Text(
          "Access Navigation for All",
          style: Theme.of(context)
              .textTheme
              .bodyMedium
              ?.copyWith(color: Colors.black54, fontSize: 12),
        ),
      ],
    );
  }
}

class FWCard extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;

  const FWCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: const Color(0xFFF2F7FF),
        borderRadius: BorderRadius.circular(18),
        boxShadow: const [
          BoxShadow(
            color: Color(0x14000000),
            blurRadius: 10,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: child,
    );
  }
}

class FWButton extends StatelessWidget {
  final String text;
  final VoidCallback? onTap;
  final Color? color;
  final Color? textColor;
  final bool loading;

  const FWButton({
    super.key,
    required this.text,
    required this.onTap,
    this.color,
    this.textColor,
    this.loading = false,
  });

  @override
  Widget build(BuildContext context) {
    final bg = color ?? const Color(0xFFBBD7FF);
    final fg = textColor ?? const Color(0xFF0C1A3A);

    return SizedBox(
      width: double.infinity,
      height: 52,
      child: ElevatedButton(
        style: ElevatedButton.styleFrom(
          backgroundColor: bg,
          foregroundColor: fg,
          disabledBackgroundColor: const Color(0xFFE3E3E3),
          disabledForegroundColor: Colors.black54,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          elevation: 0,
        ),
        onPressed: onTap,
        child: loading
            ? const SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : Text(text, style: const TextStyle(fontWeight: FontWeight.w800)),
      ),
    );
  }
}

Widget progressBar({
  required String left,
  required String right,
  required double value,
}) {
  final v = value.clamp(0.0, 1.0);
  return Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(left, style: const TextStyle(fontWeight: FontWeight.w800)),
          Text(right, style: const TextStyle(color: Colors.black54)),
        ],
      ),
      const SizedBox(height: 8),
      ClipRRect(
        borderRadius: BorderRadius.circular(999),
        child: LinearProgressIndicator(
          value: v,
          minHeight: 8,
          backgroundColor: const Color(0x22000000),
        ),
      ),
    ],
  );
}

/// ---------- Location helper (stable, no permission_handler) ----------

class LocationHelper {
  static const Duration _streamWait = Duration(seconds: 60);
  static const double _goodAccuracyMeters = 80.0;

  static Future<Position> getCurrent() async {
    final enabled = await Geolocator.isLocationServiceEnabled();
    if (!enabled) {
      // Let user open settings, but still throw so UI can show error if needed
      await Geolocator.openLocationSettings();
      throw Exception("Location service is off.");
    }

    var perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
    }
    if (perm == LocationPermission.denied ||
        perm == LocationPermission.deniedForever) {
      // Open app settings for deniedForever
      if (perm == LocationPermission.deniedForever) {
        await Geolocator.openAppSettings();
      }
      throw Exception("Location permission not granted.");
    }

    // 1) Use last known immediately if available (fast, no waiting)
    final last = await Geolocator.getLastKnownPosition();
    if (last != null) return last;

    // 2) Try stream first (most reliable, waits until GPS actually has fix)
    try {
      final settings = const LocationSettings(
        accuracy: LocationAccuracy.best,
        distanceFilter: 0,
      );

      final stream = Geolocator.getPositionStream(locationSettings: settings);

      // Wait until we get a reasonably accurate fix, or timeout.
      final pos = await stream
          .firstWhere(
            (p) => p.accuracy.isFinite && p.accuracy > 0,
          )
          .timeout(_streamWait);

      // If accuracy is still poor, keep waiting for a better one briefly.
      if (pos.accuracy > _goodAccuracyMeters) {
        try {
          final better = await stream
              .firstWhere(
                (p) =>
                    p.accuracy.isFinite &&
                    p.accuracy > 0 &&
                    p.accuracy <= _goodAccuracyMeters,
              )
              .timeout(const Duration(seconds: 20));
          return better;
        } catch (_) {
          return pos; // return whatever we have
        }
      }

      return pos;
    } on TimeoutException {
      // 3) Fallback: try currentPosition with longer timeout once
      try {
        return await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.best,
          timeLimit: const Duration(seconds: 35),
        );
      } on TimeoutException {
        // 4) Final fallback: return default origin so app doesn't freeze
        // Use your default coordinate (KL) to keep navigation working
        return Position(
          latitude: RouteSession.originLat,
          longitude: RouteSession.originLng,
          timestamp: DateTime.now(),
          accuracy: 9999,
          altitude: 0,
          altitudeAccuracy: 0,
          heading: 0,
          headingAccuracy: 0,
          speed: 0,
          speedAccuracy: 0,
        );
      }
    }
  }
}

/// ---------- TTS ----------

class Voice {
  static final FlutterTts _tts = FlutterTts();

  static Future<void> init() async {
    await _tts.setLanguage("en-US");
    await _tts.setSpeechRate(0.45);
    await _tts.setPitch(1.0);
    await _tts.setVolume(1.0);
  }

  static Future<void> speak(String text) async {
    await _tts.stop();
    await _tts.speak(text);
  }

  static Future<void> stop() async {
    await _tts.stop();
  }
}

/// ---------- Gemini AI (Image -> JSON) ----------

class AiDetectedItem {
  final String name;
  final String direction;
  final String risk;
  final double confidence;

  AiDetectedItem({
    required this.name,
    required this.direction,
    required this.risk,
    required this.confidence,
  });

  factory AiDetectedItem.fromJson(Map<String, dynamic> j) {
    return AiDetectedItem(
      name: (j["name"] ?? "Unknown").toString(),
      direction: (j["direction"] ?? "unknown").toString(),
      risk: (j["risk"] ?? "low").toString(),
      confidence: _toDouble01(j["confidence"]),
    );
  }

  static double _toDouble01(dynamic v) {
    if (v is num) {
      final d = v.toDouble();
      if (d < 0) return 0;
      if (d > 1) return 1;
      return d;
    }
    return 0.5;
  }
}

String _extractJson(String s) {
  var t = s.trim();
  t = t.replaceAll("```json", "").replaceAll("```", "").trim();

  try {
    jsonDecode(t);
    return t;
  } catch (_) {}

  final objStart = t.indexOf('{');
  final arrStart = t.indexOf('[');

  int start;
  if (objStart == -1 && arrStart == -1) {
    throw Exception("Model response is not JSON.");
  } else if (objStart == -1) {
    start = arrStart;
  } else if (arrStart == -1) {
    start = objStart;
  } else {
    start = objStart < arrStart ? objStart : arrStart;
  }

  final stack = <String>[];
  for (int i = start; i < t.length; i++) {
    final ch = t[i];
    if (ch == '{') stack.add('}');
    if (ch == '[') stack.add(']');

    if (stack.isNotEmpty && ch == stack.last) {
      stack.removeLast();
      if (stack.isEmpty) {
        final candidate = t.substring(start, i + 1).trim();
        jsonDecode(candidate);
        return candidate;
      }
    }
  }

  throw Exception("Model did not return a complete JSON object/array.");
}

Future<List<Map<String, dynamic>>> _listModels() async {
  final url = Uri.parse(
    "https://generativelanguage.googleapis.com/v1beta/models?key=$geminiApiKey",
  );

  final res = await http.get(url, headers: {
    "Content-Type": "application/json"
  }).timeout(const Duration(seconds: 20));

  if (res.statusCode != 200) {
    throw Exception("ListModels failed (${res.statusCode}).");
  }

  final data = jsonDecode(res.body);
  final models = (data["models"] as List?) ?? const [];
  return models.whereType<Map<String, dynamic>>().toList();
}

bool _supportsGenerateContent(Map<String, dynamic> m) {
  final methods = (m["supportedGenerationMethods"] as List?) ?? const [];
  return methods.any((x) => x.toString() == "generateContent");
}

String _pickModelName(List<Map<String, dynamic>> models) {
  final candidates = models.where(_supportsGenerateContent).toList();
  if (candidates.isEmpty) {
    throw Exception("No models support generateContent for this API key.");
  }

  int score(String name) {
    final n = name.toLowerCase();
    int s = 0;
    if (n.contains("pro")) s += 100;
    if (n.contains("flash")) s += 60;
    if (n.contains("1.5")) s += 20;
    if (n.contains("2.0")) s += 10;
    return s;
  }

  candidates.sort((a, b) {
    final an = (a["name"] ?? "").toString();
    final bn = (b["name"] ?? "").toString();
    return score(bn).compareTo(score(an));
  });

  final raw = (candidates.first["name"] ?? "").toString();
  return raw.startsWith("models/") ? raw.substring("models/".length) : raw;
}

String? _cachedModelName;

Future<String> _getWorkingModelName() async {
  if (_cachedModelName != null && _cachedModelName!.isNotEmpty) {
    return _cachedModelName!;
  }
  final models = await _listModels();
  final picked = _pickModelName(models);
  _cachedModelName = picked;
  return picked;
}

String _humanizeGeminiError(int statusCode, String body) {
  try {
    final j = jsonDecode(body);
    final err = (j is Map) ? j["error"] : null;
    final msg = (err is Map) ? (err["message"]?.toString() ?? "") : "";

    if (statusCode == 429) return "Rate limit reached. Please try again later.";
    if (statusCode == 401 || statusCode == 403) {
      return "API key is invalid or not allowed for this project.";
    }
    if (statusCode == 404) {
      return "Model not found for this API key. Try regenerating the key.";
    }
    if (msg.isNotEmpty) return msg;
  } catch (_) {}

  return "Request failed (HTTP $statusCode).";
}

Future<Map<String, dynamic>> analyzeImageWithGemini(
    Uint8List imageBytes) async {
  if (geminiApiKey.trim().isEmpty || geminiApiKey.contains("YOUR_")) {
    throw Exception("API key not set.");
  }

  final modelName = await _getWorkingModelName();
  final url = Uri.parse(
    "https://generativelanguage.googleapis.com/v1beta/models/$modelName:generateContent?key=$geminiApiKey",
  );

  final b64 = base64Encode(imageBytes);

  const prompt = """
Return ONLY valid JSON. No markdown. No extra text.

{
  "summary": "max 12 words",
  "items": [
    {"name":"1-3 words", "direction":"left|right|center|unknown", "risk":"low|medium|high", "confidence":0.0}
  ]
}

Rules:
- max 5 items
- confidence 0..1
""";

  final body = {
    "contents": [
      {
        "parts": [
          {"text": prompt},
          {
            "inline_data": {"mime_type": "image/jpeg", "data": b64},
          },
        ],
      },
    ],
    "generationConfig": {
      "temperature": 0.1,
      "maxOutputTokens": 1024,
      "responseMimeType": "application/json",
    },
  };

  final res = await http
      .post(
        url,
        headers: {"Content-Type": "application/json"},
        body: jsonEncode(body),
      )
      .timeout(const Duration(seconds: 40));

  if (res.statusCode != 200) {
    if (res.statusCode == 404) _cachedModelName = null;
    throw Exception(_humanizeGeminiError(res.statusCode, res.body));
  }

  final data = jsonDecode(res.body);
  final candidates = data["candidates"];
  if (candidates == null || candidates is! List || candidates.isEmpty) {
    throw Exception("No candidates returned.");
  }

  final parts = candidates[0]["content"]?["parts"];
  if (parts == null || parts is! List || parts.isEmpty) {
    throw Exception("No content parts returned.");
  }

  final text = (parts[0]["text"] ?? "").toString();
  if (text.trim().isEmpty) throw Exception("Empty response text.");

  final jsonStr = _extractJson(text);
  final decoded = jsonDecode(jsonStr);

  if (decoded is Map<String, dynamic>) return decoded;
  if (decoded is List) return {"summary": "", "items": decoded};
  throw Exception("JSON decoded but not an object/array.");
}

Future<String> summarizeItemsWithGemini(String prompt) async {
  if (geminiApiKey.trim().isEmpty) {
    throw Exception("API key not set.");
  }

  final modelName = await _getWorkingModelName();
  final url = Uri.parse(
    "https://generativelanguage.googleapis.com/v1beta/models/$modelName:generateContent?key=$geminiApiKey",
  );

  final body = {
    "contents": [
      {
        "parts": [
          {"text": prompt},
        ],
      },
    ],
    "generationConfig": {
      "temperature": 0.2,
      "maxOutputTokens": 256,
    },
  };

  final res = await http
      .post(
        url,
        headers: {"Content-Type": "application/json"},
        body: jsonEncode(body),
      )
      .timeout(const Duration(seconds: 25));

  if (res.statusCode != 200) {
    if (res.statusCode == 404) _cachedModelName = null;
    throw Exception(_humanizeGeminiError(res.statusCode, res.body));
  }

  final data = jsonDecode(res.body);
  final candidates = data["candidates"];
  if (candidates == null || candidates is! List || candidates.isEmpty) {
    throw Exception("No candidates returned.");
  }

  final parts = candidates[0]["content"]?["parts"];
  if (parts == null || parts is! List || parts.isEmpty) {
    throw Exception("No content parts returned.");
  }

  final text = (parts[0]["text"] ?? "").toString().trim();
  if (text.isEmpty) throw Exception("Empty summary.");
  return text;
}

/// ---------- Screen 1: Environment Analysis ----------

class EnvironmentAnalysisScreen extends StatefulWidget {
  const EnvironmentAnalysisScreen({super.key});

  @override
  State<EnvironmentAnalysisScreen> createState() =>
      _EnvironmentAnalysisScreenState();
}

class _EnvironmentAnalysisScreenState extends State<EnvironmentAnalysisScreen> {
  CameraController? _cam;
  bool _starting = true;
  String? _cameraError;

  Uint8List? _capturedBytes;
  bool _capturing = false;
  bool _analyzing = false;

  String _summary = "";
  List<AiDetectedItem> _items = [];
  String? _analyzeError;

  DateTime? _nextAnalyzeAllowedAt;

  @override
  void initState() {
    super.initState();
    _initCamera();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Voice.speak("Environment analysis screen. Press Capture, then Analyze.");
    });
  }

  Future<void> _initCamera() async {
    if (kIsWeb) {
      setState(() {
        _starting = false;
        _cameraError = "Camera is not supported on web in this build.";
      });
      return;
    }

    try {
      final cams = await availableCameras();
      if (cams.isEmpty) throw Exception("No camera found.");

      CameraDescription best = cams.firstWhere(
        (c) => c.lensDirection == CameraLensDirection.back,
        orElse: () => cams.first,
      );

      final backCams = cams
          .where((c) => c.lensDirection == CameraLensDirection.back)
          .toList();
      if (backCams.length >= 2) best = backCams[1];

      final c = CameraController(
        best,
        ResolutionPreset.high,
        enableAudio: false,
        imageFormatGroup: ImageFormatGroup.jpeg,
      );

      await c.initialize();
      if (!mounted) return;

      setState(() {
        _cam = c;
        _starting = false;
        _cameraError = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _cameraError = e.toString();
        _starting = false;
      });
    }
  }

  Future<void> _capture() async {
    final c = _cam;
    if (c == null || !c.value.isInitialized) return;

    try {
      setState(() {
        _capturing = true;
        _analyzeError = null;
      });

      final file = await c.takePicture();
      final bytes = await file.readAsBytes();
      if (!mounted) return;

      setState(() {
        _capturedBytes = bytes;
        _items = [];
        _summary = "";
        _capturing = false;
      });

      await Voice.speak("Photo captured. Press Analyze.");
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _capturing = false;
        _analyzeError = e.toString();
      });
    }
  }

  bool get _cooldownActive {
    final t = _nextAnalyzeAllowedAt;
    if (t == null) return false;
    return DateTime.now().isBefore(t);
  }

  String _cooldownText() {
    final t = _nextAnalyzeAllowedAt;
    if (t == null) return "";
    final diff = t.difference(DateTime.now());
    final s = diff.inSeconds;
    if (s <= 0) return "";
    return "Try again in ${s}s";
  }

  Future<void> _analyze() async {
    final bytes = _capturedBytes;

    if (bytes == null) {
      setState(() => _analyzeError = "Capture a photo first.");
      return;
    }

    if (_cooldownActive) {
      setState(() => _analyzeError = _cooldownText());
      return;
    }

    setState(() {
      _analyzing = true;
      _analyzeError = null;
      _items = [];
      _summary = "";
      _nextAnalyzeAllowedAt = DateTime.now().add(const Duration(seconds: 3));
    });

    try {
      // 1) Resize for stability
      final resizedBytes = resizeJpeg(bytes, maxSide: 1024, jpegQuality: 85);

      // 2) Write resized image to temp file for ML Kit
      final tmp = File(
        "${Directory.systemTemp.path}/env_resized_${DateTime.now().millisecondsSinceEpoch}.jpg",
      );
      await tmp.writeAsBytes(resizedBytes, flush: true);

      // 3) ML Kit detect (stable items with direction/risk)
      final analyzer = EnvAnalyzer();
      final envItems = await analyzer.detect(tmp);
      await analyzer.dispose();

      // Convert to your UI model AiDetectedItem (no UI changes)
      final parsed = envItems
          .map(
            (e) => AiDetectedItem(
              name: e.label,
              direction: e.direction,
              risk: e.risk,
              confidence: e.confidence,
            ),
          )
          .toList();

      parsed.sort((a, b) => b.confidence.compareTo(a.confidence));

      // 4) Summary: Gemini if key exists, else fallback summary (still usable)
      String summary;
      if (geminiApiKey.trim().isEmpty || geminiApiKey.contains("YOUR_")) {
        summary = EnvAnalyzer.fallbackSummary(envItems);
      } else {
        final prompt = EnvAnalyzer.buildSummaryPrompt(envItems);
        summary = await summarizeItemsWithGemini(prompt);
      }

      if (!mounted) return;
      setState(() {
        _summary = summary;
        _items = parsed.take(8).toList();
        _analyzing = false;
      });

      if (_items.isEmpty) {
        setState(() {
          _analyzeError = "No items detected. Try better light and try again.";
        });
        await Voice.speak("No results. Try again with better light.");
      } else {
        await Voice.speak("Analysis complete.");
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _analyzing = false;
        _analyzeError = e.toString();
      });
    }
  }

  @override
  void dispose() {
    _cam?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final canAnalyze = !_analyzing && !_cooldownActive;

    return AppShell(
      showBack: true,
      sectionTitle: "Environment Analysis",
      sectionSubtitle: "Capture photo and detect obstacles around you",
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 8, 18, 18),
        child: ListView(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Container(
                height: MediaQuery.of(context).size.height * 0.56,
                color: const Color(0xFF6F6F6F),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (_starting)
                      const Center(child: CircularProgressIndicator())
                    else if (_cameraError != null)
                      Center(
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Text(
                            _cameraError!,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      )
                    else
                      CameraPreview(_cam!),
                    Positioned(
                      right: 12,
                      bottom: 12,
                      child: SizedBox(
                        width: 120,
                        height: 44,
                        child: ElevatedButton(
                          onPressed: _capturing ? null : _capture,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: Colors.black,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          child: _capturing
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Text(
                                  "Capture",
                                  style: TextStyle(fontWeight: FontWeight.w900),
                                ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            if (_capturedBytes != null) ...[
              const SizedBox(height: 12),
              Text("Captured Photo",
                  style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: Image.memory(
                  _capturedBytes!,
                  height: 160,
                  fit: BoxFit.cover,
                ),
              ),
            ],
            const SizedBox(height: 14),
            FWButton(
              text: _analyzing
                  ? "Analyzing..."
                  : (_cooldownActive ? _cooldownText() : "Analyze"),
              onTap: canAnalyze ? _analyze : null,
              color: const Color(0xFFCFCFCF),
              textColor: Colors.black87,
              loading: _analyzing,
            ),
            if (_analyzeError != null) ...[
              const SizedBox(height: 10),
              FWCard(
                child: Text(
                  _analyzeError!,
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    color: Colors.red,
                  ),
                ),
              ),
            ],
            if (_summary.isNotEmpty) ...[
              const SizedBox(height: 10),
              FWCard(
                child: Text(
                  _summary,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
            ],
            const SizedBox(height: 14),
            Text("Detected Objects",
                style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 10),
            if (_items.isEmpty)
              const Text(
                "No results yet. Capture a photo, then press Analyze.",
                style: TextStyle(color: Colors.black54),
              )
            else
              ..._items.map(
                (e) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _DetectedRow(
                    name:
                        "${e.name} (${(e.confidence * 100).toStringAsFixed(0)}%)",
                    detail: "Risk: ${e.risk}   Direction: ${e.direction}",
                  ),
                ),
              ),
            const SizedBox(height: 24),
            FWButton(
              text: "Voice Navigation",
              onTap: () => Navigator.pushNamed(context, Routes.voiceInput),
              color: const Color(0xFFBBD7FF),
            ),
            const SizedBox(height: 10),
            FWButton(
              text: "Request Help",
              onTap: () => Navigator.pushNamed(context, Routes.helpInput),
              color: const Color(0xFFD7E8FF),
            ),
          ],
        ),
      ),
    );
  }
}

class _DetectedRow extends StatelessWidget {
  final String name;
  final String detail;

  const _DetectedRow({required this.name, required this.detail});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0x22000000)),
      ),
      child: Text(
        "$name\n$detail",
        style: const TextStyle(fontWeight: FontWeight.w800),
      ),
    );
  }
}

/// ---------- Route / Navigation models ----------

class RouteStep {
  final String instruction;
  final String roadName;
  final double distanceMeters;
  final double maneuverLat;
  final double maneuverLng;

  RouteStep({
    required this.instruction,
    required this.roadName,
    required this.distanceMeters,
    required this.maneuverLat,
    required this.maneuverLng,
  });
}

class RouteSession {
  static String destinationLabel = "";
  static double? destLat;
  static double? destLng;

  static double originLat = 3.1390;
  static double originLng = 101.6869;

  static List<RouteStep> steps = [];
  static int currentIndex = 0;

  static void reset() {
    destinationLabel = "";
    destLat = null;
    destLng = null;
    steps = [];
    currentIndex = 0;
  }
}

class SavedPlace {
  final String label;
  final double lat;
  final double lng;

  const SavedPlace({required this.label, required this.lat, required this.lng});

  Map<String, dynamic> toJson() => {"label": label, "lat": lat, "lng": lng};

  static SavedPlace fromJson(Map<String, dynamic> j) => SavedPlace(
        label: (j["label"] ?? "") as String,
        lat: (j["lat"] as num).toDouble(),
        lng: (j["lng"] as num).toDouble(),
      );
}

class QuickStore {
  static const _prefix = "quick_dest_";

  static Future<SavedPlace?> load(String key) async {
    final prefs = await SharedPreferences.getInstance();
    final s = prefs.getString("$_prefix$key");
    if (s == null) return null;
    return SavedPlace.fromJson(jsonDecode(s) as Map<String, dynamic>);
  }

  static Future<void> save(String key, SavedPlace place) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString("$_prefix$key", jsonEncode(place.toJson()));
  }
}

/// ---------- Voice input helper (keyboard microphone) ----------

class KeyboardVoiceInput {
  static Future<void> open(FocusNode node) async {
    node.requestFocus();
    await Future<void>.delayed(const Duration(milliseconds: 80));
    try {
      await SystemChannels.textInput.invokeMethod('TextInput.show');
    } catch (_) {}
  }
}

/// ---------- Voice Navigation Input ----------

class VoiceNavInputScreen extends StatefulWidget {
  const VoiceNavInputScreen({super.key});

  @override
  State<VoiceNavInputScreen> createState() => _VoiceNavInputScreenState();
}

class _VoiceNavInputScreenState extends State<VoiceNavInputScreen> {
  final TextEditingController _controller = TextEditingController();
  final FocusNode _focusNode = FocusNode();

  bool _loading = false;
  String? _error;

  final _quickKeys = const [
    ("home", "Home"),
    ("work", "Work"),
    ("grocery", "Grocery"),
    ("park", "Park"),
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await Voice.speak(
        "Voice navigation. Tap the field and use the keyboard microphone.",
      );
      await KeyboardVoiceInput.open(_focusNode);
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  Future<SavedPlace> _searchPlace(String query) async {
    final url = Uri.parse(
      "https://nominatim.openstreetmap.org/search?q=${Uri.encodeComponent(query)}&format=json&limit=1",
    );

    final res = await http.get(
      url,
      headers: {"User-Agent": "FindWithMeApp/1.0"},
    ).timeout(const Duration(seconds: 20));

    if (res.statusCode != 200) {
      throw Exception("Search failed.");
    }

    final data = jsonDecode(res.body);
    if (data is! List || data.isEmpty) {
      throw Exception("Destination not found.");
    }

    final lat = double.tryParse(data[0]["lat"].toString()) ?? 0.0;
    final lng = double.tryParse(data[0]["lon"].toString()) ?? 0.0;

    if (lat == 0.0 && lng == 0.0) {
      throw Exception("Destination not found.");
    }

    return SavedPlace(label: query, lat: lat, lng: lng);
  }

  Future<void> _navigateToPlace(SavedPlace place) async {
    try {
      setState(() {
        _loading = true;
        _error = null;
      });

      final pos = await LocationHelper.getCurrent();
      if (pos.accuracy >= 1000) {
        await Voice.speak(
          "GPS is not ready. Using last saved location. Move outdoors for better navigation.",
        );
      }

      RouteSession.originLat = pos.latitude;
      RouteSession.originLng = pos.longitude;

      RouteSession.destLat = place.lat;
      RouteSession.destLng = place.lng;
      RouteSession.destinationLabel = place.label;

      final routeUrl = Uri.parse(
        "https://router.project-osrm.org/route/v1/foot/"
        "${RouteSession.originLng},${RouteSession.originLat};${place.lng},${place.lat}"
        "?overview=false&steps=true",
      );

      final routeRes =
          await http.get(routeUrl).timeout(const Duration(seconds: 25));
      if (routeRes.statusCode != 200) {
        throw Exception("Routing failed.");
      }

      final routeData = jsonDecode(routeRes.body);
      final routes = routeData["routes"];
      if (routes == null || routes is! List || routes.isEmpty) {
        throw Exception("No route found.");
      }

      final legs = routes[0]["legs"];
      if (legs == null || legs is! List || legs.isEmpty) {
        throw Exception("No route found.");
      }

      final stepsRaw = (legs[0]["steps"] as List?) ?? const [];
      final steps = <RouteStep>[];

      for (final s in stepsRaw) {
        if (s is! Map) continue;

        final maneuver = (s["maneuver"] as Map?) ?? {};
        final type = (maneuver["type"] ?? "").toString();
        final modifier = (maneuver["modifier"] ?? "").toString();
        final roadName = (s["name"] ?? "").toString();
        final dist =
            (s["distance"] is num) ? (s["distance"] as num).toDouble() : 0.0;

        final loc = (maneuver["location"] as List?) ?? const [];
        final mLng = loc.length >= 2 && loc[0] is num
            ? (loc[0] as num).toDouble()
            : RouteSession.originLng;
        final mLat = loc.length >= 2 && loc[1] is num
            ? (loc[1] as num).toDouble()
            : RouteSession.originLat;

        String instruction;
        if (type == "turn") {
          instruction = modifier.isNotEmpty ? "Turn $modifier" : "Turn";
        } else if (type == "arrive") {
          instruction = "Arrive at destination";
        } else if (type == "depart") {
          instruction = "Start walking";
        } else if (type == "roundabout") {
          instruction = "Enter roundabout";
        } else if (type.isEmpty) {
          instruction = "Continue";
        } else {
          instruction = type;
        }

        if (roadName.isNotEmpty) instruction += " on $roadName";

        steps.add(
          RouteStep(
            instruction: instruction,
            roadName: roadName,
            distanceMeters: dist,
            maneuverLat: mLat,
            maneuverLng: mLng,
          ),
        );
      }

      if (steps.isEmpty) throw Exception("Route returned no steps.");

      RouteSession.steps = steps;
      RouteSession.currentIndex = 0;

      if (!mounted) return;
      Navigator.pushNamed(context, Routes.voiceStep);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
      await Voice.speak("Navigation failed. Please try again.");
    } finally {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  Future<void> _navigateToQuery(String query) async {
    final q = query.trim();
    if (q.isEmpty) {
      setState(() => _error = "Enter a destination.");
      await Voice.speak("Destination is empty.");
      return;
    }

    try {
      setState(() {
        _loading = true;
        _error = null;
      });

      final place = await _searchPlace(q);
      await Voice.speak("Navigating to ${place.label}.");
      if (!mounted) return;

      setState(() => _loading = false);
      await _navigateToPlace(place);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = e.toString();
      });
      await Voice.speak("Destination not found. Please try again.");
    }
  }

  Future<void> _tapQuick(String key, String defaultLabel) async {
    final saved = await QuickStore.load(key);
    final place = saved ?? SavedPlace(label: defaultLabel, lat: 0, lng: 0);

    if (place.lat == 0 && place.lng == 0) {
      try {
        final resolved = await _searchPlace(place.label);
        _controller.text = resolved.label;
        await _navigateToPlace(resolved);
      } catch (e) {
        setState(() => _error = e.toString());
      }
      return;
    }

    _controller.text = place.label;
    await _navigateToPlace(place);
  }

  Future<void> _saveQuick(String key, String slotLabel) async {
    final text = _controller.text.trim();
    if (text.isEmpty) {
      setState(() => _error = "Enter a destination first.");
      await Voice.speak("Enter a destination first.");
      return;
    }

    try {
      final place = await _searchPlace(text);
      await QuickStore.save(key, place);
      setState(() => _error = null);
      await Voice.speak("Saved $text to $slotLabel.");
    } catch (e) {
      setState(() => _error = e.toString());
      await Voice.speak("Save failed.");
    }
  }

  @override
  Widget build(BuildContext context) {
    final canGo = !_loading && _controller.text.trim().isNotEmpty;

    return AppShell(
      sectionTitle: "Voice Navigation",
      sectionSubtitle: "Turn-by-turn voice directions",
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 18),
        child: ListView(
          children: [
            Text("Destination", style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0x22000000)),
              ),
              child: TextField(
                controller: _controller,
                focusNode: _focusNode,
                onChanged: (_) => setState(() {}),
                textInputAction: TextInputAction.go,
                onSubmitted: (v) => _loading ? null : _navigateToQuery(v),
                decoration: const InputDecoration(
                  border: InputBorder.none,
                  hintText: "Tap here and use keyboard microphone",
                ),
              ),
            ),
            const SizedBox(height: 12),
            FWButton(
              text: "Open Voice Input",
              onTap: () async {
                await Voice.speak("Use the keyboard microphone to speak.");
                await KeyboardVoiceInput.open(_focusNode);
              },
              color: const Color(0xFFD7E8FF),
            ),
            const SizedBox(height: 12),
            FWButton(
              text: _loading ? "Navigating..." : "Navigate",
              onTap: canGo ? () => _navigateToQuery(_controller.text) : null,
              loading: _loading,
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              FWCard(
                child: Text(
                  _error!,
                  style: const TextStyle(
                    color: Colors.red,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
            const SizedBox(height: 18),
            FWCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    "Quick Destinations",
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    "Tap to navigate. Long press to save the current destination.",
                    style: TextStyle(color: Colors.black54, fontSize: 12),
                  ),
                  const SizedBox(height: 12),
                  GridView.count(
                    crossAxisCount: 2,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 12,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    children: _quickKeys.map((e) {
                      final key = e.$1;
                      final label = e.$2;
                      return _QuickTile(
                        label: label,
                        onTap: () => _tapQuick(key, label),
                        onHold: () => _saveQuick(key, label),
                      );
                    }).toList(),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickTile extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  final VoidCallback onHold;

  const _QuickTile({
    required this.label,
    required this.onTap,
    required this.onHold,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      onLongPress: onHold,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0x33000000)),
        ),
        child: Center(
          child: Text(
            label,
            style: const TextStyle(fontWeight: FontWeight.w800),
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ),
    );
  }
}

/// ---------- Voice Navigation Steps ----------

class VoiceNavStepScreen extends StatefulWidget {
  const VoiceNavStepScreen({super.key});

  @override
  State<VoiceNavStepScreen> createState() => _VoiceNavStepScreenState();
}

class _VoiceNavStepScreenState extends State<VoiceNavStepScreen> {
  StreamSubscription<Position>? _sub;
  DateTime _lastAuto = DateTime.fromMillisecondsSinceEpoch(0);
  String? _fatalError;

  static const double _autoAdvanceMeters = 10.0;
  static const int _throttleMs = 1800;

  RouteStep? get _currentSafe {
    if (RouteSession.steps.isEmpty) return null;
    final i = RouteSession.currentIndex.clamp(0, RouteSession.steps.length - 1);
    return RouteSession.steps[i];
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      try {
        if (RouteSession.steps.isEmpty) {
          setState(() => _fatalError = "No route steps available.");
          await Voice.speak("No route steps available.");
          return;
        }

        if (RouteSession.destinationLabel.trim().isNotEmpty) {
          await Voice.speak("Navigating to ${RouteSession.destinationLabel}.");
        } else {
          await Voice.speak("Starting navigation.");
        }

        await _ensureLocationPermission();
        await _speakCurrent();
        _startAutoAdvance();
      } catch (e) {
        if (!mounted) return;
        setState(() => _fatalError = e.toString());
        await Voice.speak("Location permission is required.");
      }
    });
  }

  Future<void> _ensureLocationPermission() async {
    final enabled = await Geolocator.isLocationServiceEnabled();
    if (!enabled) throw Exception("Location service is disabled.");

    var perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
    }
    if (perm == LocationPermission.denied ||
        perm == LocationPermission.deniedForever) {
      throw Exception("Location permission not granted.");
    }
  }

  Future<void> _speakCurrent() async {
    final step = _currentSafe;
    if (step == null) return;

    final metres = step.distanceMeters.isNaN
        ? 0
        : step.distanceMeters.round().clamp(0, 999999);
    final msg = "${step.instruction}. Walk about $metres meters.";
    await Voice.speak(msg);
  }

  void _startAutoAdvance() {
    _sub?.cancel();
    _sub = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 2,
      ),
    ).listen((pos) async {
      if (!mounted) return;
      final step = _currentSafe;
      if (step == null) return;

      final dist = Geolocator.distanceBetween(
        pos.latitude,
        pos.longitude,
        step.maneuverLat,
        step.maneuverLng,
      );

      final now = DateTime.now();
      if (now.difference(_lastAuto).inMilliseconds < _throttleMs) return;

      if (dist <= _autoAdvanceMeters) {
        _lastAuto = now;
        await _next(auto: true);
      }
    });
  }

  Future<void> _next({required bool auto}) async {
    if (RouteSession.currentIndex < RouteSession.steps.length - 1) {
      setState(() => RouteSession.currentIndex++);
      if (auto) await Voice.speak("Next step.");
      await _speakCurrent();
    } else {
      await _finishArrived();
    }
  }

  Future<void> _finishArrived() async {
    await Voice.speak("You have arrived at your destination.");
    if (!mounted) return;
    Navigator.pushNamed(context, Routes.voiceDone);
  }

  Future<void> _stopNav() async {
    await Voice.speak("Navigation stopped.");
    RouteSession.reset();
    if (!mounted) return;
    Navigator.popUntil(context, ModalRoute.withName(Routes.voiceInput));
  }

  @override
  void dispose() {
    _sub?.cancel();
    Voice.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_fatalError != null) {
      return AppShell(
        sectionTitle: "Voice Navigation",
        sectionSubtitle: "Turn-by-turn voice directions",
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Text(
              _fatalError!,
              style: const TextStyle(
                color: Colors.red,
                fontWeight: FontWeight.w800,
              ),
              textAlign: TextAlign.center,
            ),
          ),
        ),
      );
    }

    final steps = RouteSession.steps;
    if (steps.isEmpty) {
      return AppShell(
        sectionTitle: "Voice Navigation",
        sectionSubtitle: "Turn-by-turn voice directions",
        child: const Center(child: Text("No route steps available.")),
      );
    }

    final total = steps.length;
    final idx = RouteSession.currentIndex.clamp(0, total - 1);
    final current = _currentSafe!;
    final metres =
        current.distanceMeters < 1 ? 0 : current.distanceMeters.round();

    final upcoming = <String>[];
    for (int i = idx + 1; i < total && upcoming.length < 4; i++) {
      upcoming.add("${i + 1}. ${steps[i].instruction}");
    }

    return AppShell(
      sectionTitle: "Voice Navigation",
      sectionSubtitle: "Turn-by-turn voice directions",
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 18),
        child: ListView(
          children: [
            FWCard(
              padding: const EdgeInsets.fromLTRB(18, 20, 18, 18),
              child: Column(
                children: [
                  Text(
                    current.instruction,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    "$metres meters",
                    style: const TextStyle(color: Colors.black54),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: FWButton(
                          text: "Repeat",
                          onTap: _speakCurrent,
                          color: const Color(0xFF2F2F86),
                          textColor: Colors.white,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: FWButton(
                          text: "Next Step",
                          onTap: () => _next(auto: false),
                          color: const Color(0xFFBBD7FF),
                          textColor: const Color(0xFF0C1A3A),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  FWButton(
                    text: "Stop",
                    onTap: _stopNav,
                    color: const Color(0xFFFFD6D6),
                    textColor: Colors.black,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            FWCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  progressBar(
                    left: "Route Progress",
                    right: "Step ${idx + 1} of $total",
                    value: (idx + 1) / total,
                  ),
                  const SizedBox(height: 14),
                  if (upcoming.isEmpty)
                    const Text(
                      "Almost there...",
                      style: TextStyle(fontWeight: FontWeight.w800),
                    )
                  else
                    ...upcoming.map(
                      (t) => Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Text(
                          t,
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// ---------- Voice Navigation Done ----------

class VoiceNavDoneScreen extends StatefulWidget {
  const VoiceNavDoneScreen({super.key});

  @override
  State<VoiceNavDoneScreen> createState() => _VoiceNavDoneScreenState();
}

class _VoiceNavDoneScreenState extends State<VoiceNavDoneScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Voice.speak("You have arrived at your destination.");
    });
  }

  @override
  void dispose() {
    Voice.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final total = RouteSession.steps.isEmpty ? 1 : RouteSession.steps.length;

    return AppShell(
      sectionTitle: "Voice Navigation",
      sectionSubtitle: "Turn-by-turn voice directions",
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 18),
        child: ListView(
          children: [
            FWCard(
              padding: const EdgeInsets.fromLTRB(18, 26, 18, 26),
              child: const Column(
                children: [
                  Text(
                    "Arrival Complete",
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900),
                  ),
                  SizedBox(height: 10),
                  Text(
                    "You have arrived.",
                    textAlign: TextAlign.center,
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            FWCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  progressBar(
                    left: "Route Progress",
                    right: "Step $total of $total",
                    value: 1.0,
                  ),
                  const SizedBox(height: 18),
                  const Center(
                    child: Text(
                      "DONE",
                      style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  FWButton(
                    text: "Back to Voice Navigation",
                    onTap: () {
                      RouteSession.reset();
                      Navigator.popUntil(
                        context,
                        ModalRoute.withName(Routes.voiceInput),
                      );
                    },
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// ---------- Request Help (keyboard microphone) ----------

class RequestHelpInputScreen extends StatefulWidget {
  const RequestHelpInputScreen({super.key});

  @override
  State<RequestHelpInputScreen> createState() => _RequestHelpInputScreenState();
}

class _RequestHelpInputScreenState extends State<RequestHelpInputScreen> {
  final TextEditingController _controller = TextEditingController();
  final FocusNode _focusNode = FocusNode();

  bool _sending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await Voice.speak(
          "Request help. Tap the field and use keyboard microphone.");
      await KeyboardVoiceInput.open(_focusNode);
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  Future<void> _clear() async {
    _controller.clear();
    setState(() => _error = null);
    await Voice.speak("Cleared.");
    await KeyboardVoiceInput.open(_focusNode);
  }

  Future<void> _requestHelp() async {
    if (_sending) return;

    final dest = _controller.text.trim();
    if (dest.isEmpty) {
      setState(() => _error = "Destination is empty.");
      await Voice.speak("Destination is empty.");
      return;
    }

    setState(() {
      _sending = true;
      _error = null;
    });

    try {
      await Voice.speak("Requesting help for $dest.");
      if (!mounted) return;
      Navigator.pushNamed(context, Routes.helpWaiting);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final canSend = !_sending && _controller.text.trim().isNotEmpty;

    return AppShell(
      sectionTitle: "Request Help",
      sectionSubtitle: "Request assistance from a volunteer",
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: ListView(
          children: [
            FWCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    "Destination for Help",
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0x22000000)),
                    ),
                    child: TextField(
                      controller: _controller,
                      focusNode: _focusNode,
                      onChanged: (_) => setState(() {}),
                      textInputAction: TextInputAction.done,
                      decoration: const InputDecoration(
                        border: InputBorder.none,
                        hintText: "Tap here and use keyboard microphone",
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  FWButton(
                    text: "Open Voice Input",
                    onTap: () async {
                      await Voice.speak("Use the keyboard microphone.");
                      await KeyboardVoiceInput.open(_focusNode);
                    },
                    color: const Color(0xFFD7E8FF),
                  ),
                  const SizedBox(height: 12),
                  FWButton(
                    text: "Clear",
                    onTap: _controller.text.trim().isEmpty ? null : _clear,
                    color: const Color(0xFFCFCFCF),
                    textColor: Colors.black87,
                  ),
                  const SizedBox(height: 12),
                  FWButton(
                    text: _sending ? "Sending..." : "Request Help",
                    onTap: canSend ? _requestHelp : null,
                    loading: _sending,
                    color: const Color(0xFFBBD7FF),
                  ),
                ],
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              FWCard(
                child: Text(
                  _error!,
                  style: const TextStyle(
                    color: Colors.red,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class RequestHelpWaitingScreen extends StatefulWidget {
  const RequestHelpWaitingScreen({super.key});

  @override
  State<RequestHelpWaitingScreen> createState() =>
      _RequestHelpWaitingScreenState();
}

class _RequestHelpWaitingScreenState extends State<RequestHelpWaitingScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await Voice.speak("Waiting for a volunteer to accept your request.");
    });
  }

  @override
  Widget build(BuildContext context) {
    return AppShell(
      sectionTitle: "Request Help",
      sectionSubtitle: "Waiting for a volunteer",
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 8, 18, 18),
        child: Column(
          children: [
            const SizedBox(height: 30),
            FWCard(
              child: const Column(
                children: [
                  SizedBox(height: 10),
                  Text(
                    "Waiting for a volunteer",
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
                  ),
                  SizedBox(height: 12),
                  Text(
                    "Please stay where you are.\nYou will be notified once someone accepts.",
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.black54,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  SizedBox(height: 20),
                  CircularProgressIndicator(strokeWidth: 3),
                  SizedBox(height: 20),
                ],
              ),
            ),
            const SizedBox(height: 30),
            FWButton(
              text: "Cancel Request",
              onTap: () async {
                await Voice.speak("Request cancelled.");
                if (!mounted) return;
                Navigator.pop(context);
              },
              color: const Color(0xFFFFD6D6),
              textColor: Colors.black,
            ),
          ],
        ),
      ),
    );
  }
}
