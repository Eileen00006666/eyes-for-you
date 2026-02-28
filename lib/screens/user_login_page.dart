import 'package:flutter/material.dart';
import '../ui/app_theme.dart';
import '../ui/widgets.dart';
import 'user_home_page.dart';
import 'package:flutter/services.dart';

class UserLoginPage extends StatefulWidget {
  static const String route = '/user-login';
  const UserLoginPage({super.key});

  @override
  State<UserLoginPage> createState() => _UserLoginPageState();
}

class _UserLoginPageState extends State<UserLoginPage> {
  final FocusNode _nameFocus = FocusNode();
  final TextEditingController _nameCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _nameFocus.dispose();
    super.dispose();
  }

  Future<void> _openKeyboardMic() async {
    _nameFocus.requestFocus();

    await Future<void>.delayed(const Duration(milliseconds: 80));
    try {
      await SystemChannels.textInput.invokeMethod('TextInput.show');
    } catch (_) {}

    if (!mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Tap the keyboard microphone 🎤 to speak your name'),
        duration: Duration(seconds: 3),
      ),
    );
  }

  void _continue() {
    final name = _nameCtrl.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter your name')),
      );
      return;
    }

    Navigator.pushNamed(
      context,
      UserHomePage.route,
      arguments: UserHomeArgs(name: name),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bg,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 26),
          child: Column(
            children: [
              const SizedBox(height: 40),
              Text('FindWithMe', style: AppTheme.brandTitle(40)),
              const SizedBox(height: 6),
              const Text('Access Navigation for All', style: AppTheme.subtitle),
              const SizedBox(height: 28),
              RoundedPanel(
                child: Column(
                  children: [
                    const SizedBox(height: 8),
                    const Text(
                      'Your Name',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        fontFamily: 'serif',
                      ),
                    ),
                    const SizedBox(height: 18),
                    PillButton(
                      text: 'Press here for record\nyour name',
                      onPressed: () => _openKeyboardMic(),
                    ),
                    const SizedBox(height: 18),
                    TextField(controller: _nameCtrl, focusNode: _nameFocus),
                    const SizedBox(height: 60),
                    SizedBox(
                      width: 220,
                      height: 110,
                      child: ElevatedButton(
                        onPressed: _continue,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.pill,
                          foregroundColor: Colors.black,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(46),
                          ),
                        ),
                        child: const Text(
                          'Continue',
                          style: TextStyle(
                            fontSize: 26,
                            fontWeight: FontWeight.w700,
                            fontFamily: 'serif',
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'If correct, please press continue',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.black.withOpacity(0.5),
                        fontFamily: 'serif',
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              const SizedBox(height: 20),
              const BottomHomeIndicator(),
              const SizedBox(height: 10),
            ],
          ),
        ),
      ),
    );
  }
}
