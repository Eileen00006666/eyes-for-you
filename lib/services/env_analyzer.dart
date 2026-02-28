import 'dart:io';
import 'dart:ui';
import 'dart:math';
import 'dart:typed_data';

import 'package:google_mlkit_object_detection/google_mlkit_object_detection.dart';
import 'package:image/image.dart' as img;

class EnvItem {
  final String label;
  final String direction; // left/center/right/unknown
  final String risk; // low/medium/high
  final double confidence;

  EnvItem({
    required this.label,
    required this.direction,
    required this.risk,
    required this.confidence,
  });

  Map<String, dynamic> toJson() => {
        "name": label,
        "direction": direction,
        "risk": risk,
        "confidence": confidence,
      };
}

/// Resize JPEG bytes to improve reliability (avoid huge uploads / slow).
Uint8List resizeJpeg(
  Uint8List jpegBytes, {
  int maxSide = 1024,
  int jpegQuality = 85,
}) {
  final decoded = img.decodeImage(jpegBytes);
  if (decoded == null) return jpegBytes;

  final w = decoded.width;
  final h = decoded.height;
  final longest = max(w, h);

  if (longest <= maxSide) {
    return Uint8List.fromList(img.encodeJpg(decoded, quality: jpegQuality));
  }

  final scale = maxSide / longest;
  final newW = max(1, (w * scale).round());
  final newH = max(1, (h * scale).round());

  final resized = img.copyResize(decoded, width: newW, height: newH);
  return Uint8List.fromList(img.encodeJpg(resized, quality: jpegQuality));
}

String _directionFromBox(Rect box, double imageW) {
  if (imageW <= 0) return "unknown";
  final cx = box.left + box.width / 2;
  final t1 = imageW / 3.0;
  final t2 = 2 * imageW / 3.0;
  if (cx < t1) return "left";
  if (cx < t2) return "center";
  return "right";
}

/// Risk heuristic by bbox area ratio (bigger => closer => higher risk).
String _riskFromBox(Rect box, double imageW, double imageH) {
  if (imageW <= 0 || imageH <= 0) return "medium";
  final imgArea = imageW * imageH;
  final boxArea = max(1.0, box.width * box.height);
  final ratio = boxArea / imgArea;

  // tuneable thresholds
  if (ratio >= 0.18) return "high";
  if (ratio >= 0.06) return "medium";
  return "low";
}

double _clamp01(double v) => v < 0 ? 0 : (v > 1 ? 1 : v);

class EnvAnalyzer {
  final ObjectDetector _detector = ObjectDetector(
    options: ObjectDetectorOptions(
      mode: DetectionMode.single,
      classifyObjects: true,
      multipleObjects: true,
    ),
  );

  Future<List<EnvItem>> detect(File imageFile) async {
    final input = InputImage.fromFile(imageFile);
    final objects = await _detector.processImage(input);

    // Read size to compute direction/risk
    final bytes = await imageFile.readAsBytes();
    final decoded = img.decodeImage(bytes);
    final imageW = decoded?.width.toDouble() ?? 0.0;
    final imageH = decoded?.height.toDouble() ?? 0.0;

    final items = <EnvItem>[];

    for (final obj in objects) {
      final box = obj.boundingBox;

      String label = "object";
      double conf = 0.50;

      if (obj.labels.isNotEmpty) {
        final best =
            obj.labels.reduce((a, b) => a.confidence >= b.confidence ? a : b);
        label = best.text.isNotEmpty ? best.text : "object";
        conf = best.confidence;
      }

      final dir = _directionFromBox(box, imageW);
      final risk = _riskFromBox(box, imageW, imageH);

      // boost confidence slightly if object is large
      final areaRatio = (imageW > 0 && imageH > 0)
          ? (box.width * box.height) / (imageW * imageH)
          : 0.0;
      final boosted = _clamp01(conf + min(0.15, areaRatio * 0.6));

      items.add(
        EnvItem(
          label: label,
          direction: dir,
          risk: risk,
          confidence: boosted,
        ),
      );
    }

    int riskRank(String r) => r == "high" ? 3 : (r == "medium" ? 2 : 1);
    items.sort((a, b) {
      final rr = riskRank(b.risk) - riskRank(a.risk);
      if (rr != 0) return rr;
      return b.confidence.compareTo(a.confidence);
    });

    return items;
  }

  Future<void> dispose() async {
    await _detector.close();
  }

  static String buildSummaryPrompt(List<EnvItem> items) {
    // Gemini only writes a safe short summary based on items.
    final json = items.map((e) => e.toJson()).toList();
    return """
You are assisting a visually-impaired user.

Write a short, clear safety-focused summary in 2-4 sentences, based ONLY on the detected items JSON below.
- Do NOT invent new objects.
- Do NOT change direction/risk/confidence.
- Mention high-risk items first.
- End with a simple suggestion.

Detected items JSON:
$json
""";
  }

  static String fallbackSummary(List<EnvItem> items) {
    if (items.isEmpty) return "No obstacles detected. Try better lighting.";
    final top = items.take(3).toList();
    final high = top.where((e) => e.risk == "high").toList();
    if (high.isNotEmpty) {
      final names = high.map((e) => "${e.label} (${e.direction})").join(", ");
      return "High risk: $names. Move slowly and avoid that direction.";
    }
    final names = top.map((e) => "${e.label} (${e.direction})").join(", ");
    return "Detected: $names. Keep walking carefully and stay centered.";
  }
}
