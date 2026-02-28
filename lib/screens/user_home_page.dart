import 'package:flutter/material.dart';
import 'package:flutter_tts/flutter_tts.dart';

import '../ui/app_theme.dart';
import '../ui/widgets.dart';

class UserHomeArgs {
  final String name;
  const UserHomeArgs({required this.name});
}

class UserHomePage extends StatefulWidget {
  static const String route = '/user-home';
  const UserHomePage({super.key});

  @override
  State<UserHomePage> createState() => _UserHomePageState();
}

class _UserHomePageState extends State<UserHomePage> {
  final FlutterTts _tts = FlutterTts();

  // Voice list from device (Android/iOS/Windows voices, browser voices on web if available)
  List<dynamic> _voices = [];
  dynamic _selectedVoice;

  // Controls
  double _rate = 0.45; // 0.0 ~ 1.0 (platform-dependent)
  double _pitch = 1.0; // usually 0.5 ~ 2.0

  String _introText(String name) => '''
Welcome, $name!
Very pleasure for helping you.
Below have three features to let you choose for your needs.
If you don't want use it, you can click the log out button at your right up side.
You can click the button of three features, and it will trigger it and let you know what the function for each feature.
''';

  @override
  void initState() {
    super.initState();

    // Load voices and then speak after first frame (route args available)
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await _loadVoices();
      await _speakIntro();
    });
  }

  Future<void> _loadVoices() async {
    try {
      final voices = await _tts.getVoices;
      if (!mounted) return;

      setState(() {
        _voices = (voices is List) ? voices : [];
      });

      if (_voices.isNotEmpty && _selectedVoice == null) {
        dynamic pick = _voices.first;

        dynamic findVoice(bool Function(dynamic v) test) {
          for (final v in _voices) {
            if (test(v)) return v;
          }
          return null;
        }

        String voiceName(dynamic v) {
          if (v is Map) return (v['name'] ?? '').toString();
          return v.toString();
        }

        String voiceLocale(dynamic v) {
          if (v is Map) return (v['locale'] ?? '').toString();
          return '';
        }

        final enVoice =
            findVoice((v) => voiceLocale(v).toLowerCase().contains('en'));
        if (enVoice != null) pick = enVoice;

        final femaleEn = findVoice((v) {
          final n = voiceName(v).toLowerCase();
          final loc = voiceLocale(v).toLowerCase();
          return loc.contains('en') &&
              (n.contains('female') || n.contains('woman') || n.contains('f'));
        });
        if (femaleEn != null) pick = femaleEn;

        setState(() => _selectedVoice = pick);

        await _applyTtsSettings();
      }
    } catch (_) {}
  }

  Future<void> _applyTtsSettings() async {
    try {
      await _tts.setLanguage('en-GB');
      await _tts
          .setVoice({"name": "en-us-x-sfg#female_1-local", "locale": "en-US"});

      await _tts.setSpeechRate(0.6);
      await _tts.setPitch(1.2);
      await _tts.setVolume(1.0);

      if (_selectedVoice != null) {
        if (_selectedVoice is Map) {
          await _tts.setVoice({
            "name": (_selectedVoice['name'] ?? '').toString(),
            "locale": (_selectedVoice['locale'] ?? 'en-US').toString(),
          });
        } else {
          await _tts.setVoice(_selectedVoice);
        }
      }
    } catch (_) {}
  }

  Future<void> _speakIntro() async {
    final args = ModalRoute.of(context)?.settings.arguments as UserHomeArgs?;
    final name = args?.name ?? 'User';

    try {
      await _applyTtsSettings();
      await _tts.stop();
      await _tts.speak(_introText(name));
    } catch (_) {}
  }

  Future<void> _stopSpeaking() async {
    try {
      await _tts.stop();
    } catch (_) {}
  }

  @override
  void dispose() {
    _stopSpeaking();
    super.dispose();
  }

  String _voiceLabel(dynamic v) {
    if (v is Map) {
      final name = (v['name'] ?? '').toString();
      final locale = (v['locale'] ?? '').toString();
      if (locale.isEmpty) return name.isEmpty ? 'Voice' : name;
      return '$name ($locale)';
    }
    return v.toString();
  }

  Widget _featureCard({
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(
            fontFamily: 'serif',
            fontSize: 20,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 10),
        GestureDetector(
          onTap: onTap,
          child: Container(
            height: 84,
            padding: const EdgeInsets.symmetric(horizontal: 18),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.55),
              borderRadius: BorderRadius.circular(22),
            ),
            child: Row(
              children: [
                Icon(icon, size: 38),
                const SizedBox(width: 16),
                Expanded(
                  child: Text(
                    subtitle,
                    style: TextStyle(
                      fontFamily: 'serif',
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: Colors.black.withOpacity(0.45),
                      height: 1.3,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final args = ModalRoute.of(context)?.settings.arguments as UserHomeArgs?;
    final name = args?.name ?? 'User';

    return Scaffold(
      backgroundColor: AppTheme.bg,
      body: SafeArea(
        child: SingleChildScrollView(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 26),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 18),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const SizedBox(width: 40),
                        Column(
                          children: [
                            Text('FindWithMe', style: AppTheme.brandTitle(34)),
                            const SizedBox(height: 4),
                            const Text('Access Navigation for All',
                                style: AppTheme.subtitle),
                          ],
                        ),
                        IconButton(
                          tooltip: 'Logout',
                          onPressed: () =>
                              Navigator.popUntil(context, (r) => r.isFirst),
                          icon: const Icon(Icons.logout),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.55),
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Voice Settings',
                            style: TextStyle(
                                fontFamily: 'serif',
                                fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 10),
                          if (_voices.isEmpty)
                            Text(
                              'No voice list available (depends on device/browser). You can still use Replay.',
                              style: TextStyle(
                                fontFamily: 'serif',
                                fontSize: 12,
                                color: Colors.black.withOpacity(0.6),
                              ),
                            )
                          else
                            DropdownButtonHideUnderline(
                              child: DropdownButton<dynamic>(
                                isExpanded: true,
                                value: _selectedVoice,
                                hint: const Text('Select Voice'),
                                items: _voices
                                    .map(
                                      (v) => DropdownMenuItem<dynamic>(
                                        value: v,
                                        child: Text(
                                          _voiceLabel(v),
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                    )
                                    .toList(),
                                onChanged: (v) async {
                                  setState(() => _selectedVoice = v);
                                  await _applyTtsSettings();
                                },
                              ),
                            ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              const Text('Speed',
                                  style: TextStyle(fontFamily: 'serif')),
                              Expanded(
                                child: Slider(
                                  value: _rate,
                                  min: 0.2,
                                  max: 0.8,
                                  onChanged: (val) =>
                                      setState(() => _rate = val),
                                  onChangeEnd: (_) => _applyTtsSettings(),
                                ),
                              ),
                            ],
                          ),
                          Row(
                            children: [
                              const Text('Pitch',
                                  style: TextStyle(fontFamily: 'serif')),
                              Expanded(
                                child: Slider(
                                  value: _pitch,
                                  min: 0.7,
                                  max: 1.4,
                                  onChanged: (val) =>
                                      setState(() => _pitch = val),
                                  onChangeEnd: (_) => _applyTtsSettings(),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              ElevatedButton.icon(
                                onPressed: _speakIntro,
                                icon: const Icon(Icons.volume_up),
                                label: const Text('Replay'),
                              ),
                              const SizedBox(width: 10),
                              OutlinedButton.icon(
                                onPressed: _stopSpeaking,
                                icon: const Icon(Icons.stop),
                                label: const Text('Stop'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Welcome, $name !',
                      style: const TextStyle(
                        fontFamily: 'serif',
                        fontWeight: FontWeight.w800,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Very pleasure for helping you.\n'
                      'Below have three features to let you choose for your needs.\n'
                      'If you don’t want use it, u can click the log out button at\n'
                      'your right up side.\n'
                      'You can click the button of three features, and it will\n'
                      'trigger it and let you know what the function for each\n'
                      'feature.',
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 13,
                        height: 1.5,
                        color: Colors.black.withOpacity(0.75),
                      ),
                    ),
                    const SizedBox(height: 28),
                    _featureCard(
                      icon: Icons.photo_camera_outlined,
                      title: 'Environment Analysis',
                      subtitle: 'Analyze your surroundings and\nobstacles',
                      onTap: () => Navigator.pushNamed(context, '/env'),
                    ),
                    const SizedBox(height: 22),
                    _featureCard(
                      icon: Icons.map_outlined,
                      title: 'Voice Navigation',
                      subtitle: 'Get turn-by-turn voice directions',
                      onTap: () => Navigator.pushNamed(context, '/voice-input'),
                    ),
                    const SizedBox(height: 22),
                    _featureCard(
                      icon: Icons.help_outline,
                      title: 'Request Help',
                      subtitle: 'Connect with a volunteer for\nassistance',
                      onTap: () => Navigator.pushNamed(context, '/help-input'),
                    ),
                    const SizedBox(height: 26),
                    const BottomHomeIndicator(),
                    const SizedBox(height: 10),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
