import 'package:flutter/material.dart';
import '../ui/app_theme.dart';
import '../ui/widgets.dart';

class VolunteerArgs {
  final String name;
  final String location;
  const VolunteerArgs({required this.name, required this.location});
}

class VolunteerHomePage extends StatelessWidget {
  static const String route = '/volunteer-home';
  const VolunteerHomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final args = ModalRoute.of(context)?.settings.arguments as VolunteerArgs?;
    final name = args?.name ?? 'Volunteer';
    final location = args?.location ?? 'Unknown';

    return Scaffold(
      backgroundColor: AppTheme.bg,
      body: SafeArea(
        // Fix overflow: make the whole page scrollable
        child: SingleChildScrollView(
          child: Center(
            // Nice on web: limit width like phone screen
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 26),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 18),

                    // Top bar with logout icon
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

                    // Welcome text
                    Text(
                      'Welcome, $name !',
                      style: const TextStyle(
                        fontFamily: 'serif',
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Thanks for your time and your help\n'
                      'We will help you find people who need help based on\n'
                      'the location you provide before',
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 13,
                        height: 1.35,
                        color: Colors.black.withOpacity(0.70),
                      ),
                    ),

                    const SizedBox(height: 18),

                    const Text(
                      'Location provided',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontWeight: FontWeight.w800,
                        fontSize: 16,
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Location pill
                    Center(
                      child: Container(
                        width: 260,
                        padding: const EdgeInsets.symmetric(vertical: 18),
                        decoration: BoxDecoration(
                          color: AppTheme.pill,
                          borderRadius: BorderRadius.circular(40),
                        ),
                        child: Text(
                          location,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontFamily: 'serif',
                            fontSize: 18,
                            fontWeight: FontWeight.w600,
                            color: Colors.black.withOpacity(0.55),
                          ),
                        ),
                      ),
                    ),

                    const SizedBox(height: 10),
                    Text(
                      'If wrong, click the log out button to choose the correct location',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 11.5,
                        color: Colors.black.withOpacity(0.55),
                      ),
                    ),

                    const SizedBox(height: 18),

                    // Active Help Requests card
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 18, vertical: 18),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.65),
                        borderRadius: BorderRadius.circular(34),
                      ),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: const [
                              Icon(Icons.pan_tool_alt_outlined, size: 18),
                              SizedBox(width: 8),
                              Text(
                                'Active Help Requests',
                                style: TextStyle(
                                  fontFamily: 'serif',
                                  fontWeight: FontWeight.w800,
                                  fontSize: 16,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 18),

                          Container(
                            width: 64,
                            height: 64,
                            decoration: BoxDecoration(
                              color: AppTheme.panel,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.pan_tool_alt_outlined,
                              size: 28,
                              color: Colors.black.withOpacity(0.55),
                            ),
                          ),

                          const SizedBox(height: 14),
                          Text(
                            'No pending help requests',
                            style: TextStyle(
                              fontFamily: 'serif',
                              fontSize: 13,
                              color: Colors.black.withOpacity(0.65),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Check back later or refresh to see new requests',
                            style: TextStyle(
                              fontFamily: 'serif',
                              fontSize: 11.5,
                              color: Colors.black.withOpacity(0.55),
                            ),
                          ),

                          const SizedBox(height: 12),

                          // Optional Refresh button (looks nice)
                          SizedBox(
                            height: 46,
                            child: ElevatedButton(
                              onPressed: () {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                      content: Text('Mock: Refresh requests')),
                                );
                              },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppTheme.navy,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(26),
                                ),
                              ),
                              child: const Text(
                                'Refresh',
                                style: TextStyle(
                                  fontFamily: 'serif',
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 16),

                    // How To Help card (blue/purple panel)
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: const Color(0xFFD5DDF7),
                        borderRadius: BorderRadius.circular(28),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: const [
                          Center(
                            child: Text(
                              '❓ How To Help',
                              style: TextStyle(
                                fontFamily: 'serif',
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                              ),
                            ),
                          ),
                          SizedBox(height: 12),
                          Text(
                            '1. Accept a help request from someone who needs navigation assistance',
                            style: TextStyle(fontFamily: 'serif', height: 1.4),
                          ),
                          SizedBox(height: 6),
                          Text(
                            '2. Use text chat to provide clear, simple directions',
                            style: TextStyle(fontFamily: 'serif', height: 1.4),
                          ),
                          SizedBox(height: 6),
                          Text(
                            '3. Be patient and descriptive - they may be using screen readers',
                            style: TextStyle(fontFamily: 'serif', height: 1.4),
                          ),
                          SizedBox(height: 6),
                          Text(
                            '4. Mark the request as complete when they\'ve reached their destination',
                            style: TextStyle(fontFamily: 'serif', height: 1.4),
                          ),
                        ],
                      ),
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
