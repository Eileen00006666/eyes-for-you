import 'package:flutter/material.dart';

class AppTheme {
  static const Color bg = Color(0xFFEAF5FF);      // background light blue
  static const Color navy = Color(0xFF262A6B);    // button navy
  static const Color panel = Color(0xFFD9ECFF);   // big panel blue
  static const Color pill = Color(0xFFF3F8FF);    // pill button color
  static const Color title = Color(0xFF2A2A7A);

  static TextStyle brandTitle(double size) => TextStyle(
        fontSize: size,
        fontWeight: FontWeight.w700,
        color: title,
        fontFamily: 'serif',
      );

  static const TextStyle subtitle = TextStyle(
    fontSize: 14,
    fontWeight: FontWeight.w600,
    color: Colors.black,
    fontFamily: 'serif',
  );

  static TextStyle bigHeading(double size) => TextStyle(
        fontSize: size,
        fontWeight: FontWeight.w800,
        color: Colors.black,
        fontFamily: 'serif',
      );
}
