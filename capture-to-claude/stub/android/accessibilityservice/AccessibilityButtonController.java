package android.accessibilityservice;
public final class AccessibilityButtonController {
  public void registerAccessibilityButtonCallback(AccessibilityButtonCallback c){}
  public static abstract class AccessibilityButtonCallback { public void onClicked(AccessibilityButtonController c){} public void onAvailabilityChanged(AccessibilityButtonController c,boolean a){} }
}
