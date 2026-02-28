import 'package:flutter/material.dart';
import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';

import '../ui/app_theme.dart';
import '../ui/widgets.dart';
import 'volunteer_home_page.dart';

class VolunteerLoginPage extends StatefulWidget {
  static const String route = '/volunteer-login';
  const VolunteerLoginPage({super.key});

  @override
  State<VolunteerLoginPage> createState() => _VolunteerLoginPageState();
}

class _VolunteerLoginPageState extends State<VolunteerLoginPage> {
  final TextEditingController _nameCtrl = TextEditingController();

  String _location = 'Not set';
  bool _locLoading = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    super.dispose();
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  // Detect current location (GPS -> city name)
  Future<void> _useCurrentLocation() async {
    setState(() => _locLoading = true);

    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        _toast('Location services are disabled. Please enable GPS.');
        return;
      }

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }

      if (permission == LocationPermission.denied) {
        _toast('Location permission denied.');
        return;
      }

      if (permission == LocationPermission.deniedForever) {
        _toast('Permission denied forever. Enable it in Settings.');
        return;
      }

      final pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );

      final placemarks =
          await placemarkFromCoordinates(pos.latitude, pos.longitude);
      final place = placemarks.isNotEmpty ? placemarks.first : null;

      final city =
          (place?.locality?.isNotEmpty ?? false) ? place!.locality! : null;
      final admin = (place?.administrativeArea?.isNotEmpty ?? false)
          ? place!.administrativeArea!
          : null;

      setState(() {
        _location = city ??
            admin ??
            '${pos.latitude.toStringAsFixed(5)}, ${pos.longitude.toStringAsFixed(5)}';
      });

      _toast('Detected: $_location');
    } catch (e) {
      _toast('Failed to get location: $e');
    } finally {
      if (mounted) setState(() => _locLoading = false);
    }
  }

  // Manual choose list (bottom sheet)
  Future<void> _chooseLocation() async {
    final options = <String>[
      'Petaling Jaya',
      'Kuala Lumpur',
      'Subang Jaya',
      'Shah Alam',
      'Cyberjaya',
      'Putrajaya',
      'Puchong',
      'Cheras',
      'Ampang',
      'Kajang',
      'Bangi',
      'Klang',
      'Sungai Buloh',
      'Damansara',
      'Mont Kiara',
      'Johor Bahru',
      'Melaka',
      'Ipoh',
      'Penang (George Town)',
      'Kuantan',
      'Kota Kinabalu',
      'Kuching',
    ];

    final picked = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Choose Location',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                ),
              ),
              const SizedBox(height: 10),
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: options.length,
                  separatorBuilder: (_, __) => const Divider(height: 1),
                  itemBuilder: (_, i) => ListTile(
                    title: Text(options[i]),
                    onTap: () => Navigator.pop(ctx, options[i]),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );

    if (picked != null) {
      setState(() => _location = picked);
      _toast('Selected: $_location');
    }
  }

  void _continue() {
    final name = _nameCtrl.text.trim();
    if (name.isEmpty) {
      _toast('Please enter your name');
      return;
    }
    if (_location == 'Not set') {
      _toast('Please set location (detect or choose)');
      return;
    }

    Navigator.pushNamed(
      context,
      VolunteerHomePage.route,
      arguments: VolunteerArgs(name: name, location: _location),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bg,
      body: SafeArea(
        // scroll so no overflow
        child: SingleChildScrollView(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 26),
                child: Column(
                  children: [
                    const SizedBox(height: 40),
                    Text('FindWithMe', style: AppTheme.brandTitle(40)),
                    const SizedBox(height: 6),
                    const Text('Access Navigation for All',
                        style: AppTheme.subtitle),
                    const SizedBox(height: 28),
                    RoundedPanel(
                      child: Column(
                        children: [
                          const SizedBox(height: 6),

                          const Text(
                            'Your Name',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              fontFamily: 'serif',
                            ),
                          ),
                          const SizedBox(height: 14),

                          // Name input pill
                          SizedBox(
                            height: 64,
                            width: double.infinity,
                            child: Container(
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 18),
                              decoration: BoxDecoration(
                                color: AppTheme.pill,
                                borderRadius: BorderRadius.circular(38),
                              ),
                              child: Center(
                                child: TextField(
                                  controller: _nameCtrl,
                                  decoration: const InputDecoration(
                                    hintText: 'Enter your name...',
                                    border: InputBorder.none,
                                  ),
                                  style: const TextStyle(
                                      fontFamily: 'serif', fontSize: 18),
                                ),
                              ),
                            ),
                          ),

                          const SizedBox(height: 22),

                          const Text(
                            'Your Location',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              fontFamily: 'serif',
                            ),
                          ),
                          const SizedBox(height: 14),

                          // Detect current location button (THIS is what you want)
                          SizedBox(
                            height: 64,
                            width: double.infinity,
                            child: ElevatedButton(
                              onPressed:
                                  _locLoading ? null : _useCurrentLocation,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppTheme.navy,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(38),
                                ),
                              ),
                              child: _locLoading
                                  ? const SizedBox(
                                      height: 22,
                                      width: 22,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : const Text(
                                      'Use Current Location',
                                      style: TextStyle(
                                        fontFamily: 'serif',
                                        fontSize: 16,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                            ),
                          ),

                          const SizedBox(height: 12),

                          // Manual choose list (your bottom sheet)
                          PillButton(
                            text:
                                'Choose your current location for finding ...',
                            onPressed: _chooseLocation,
                          ),

                          const SizedBox(height: 10),
                          Text(
                            'Selected: $_location',
                            style: TextStyle(
                              fontSize: 12,
                              color: Colors.black.withOpacity(0.55),
                              fontFamily: 'serif',
                            ),
                          ),

                          const SizedBox(height: 40),

                          // Continue button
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
