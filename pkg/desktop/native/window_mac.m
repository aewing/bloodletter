// The app's window on macOS: one WKWebView.
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>

@interface BLWindow : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate>
@property(copy) NSString *home;
@end

@implementation BLWindow

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app {
	return YES;
}

// Stops the loop instead of leaving the program, so Blood can finish what it is writing.
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)app {
	[app stop:nil];
	[app postEvent:[NSEvent otherEventWithType:NSEventTypeApplicationDefined location:NSZeroPoint modifierFlags:0 timestamp:0 windowNumber:0 context:nil subtype:0 data1:0 data2:0]
	       atStart:YES];
	return NSTerminateCancel;
}

- (void)openOutside:(NSURL *)url {
	if ([url.scheme isEqualToString:@"https"]) [NSWorkspace.sharedWorkspace openURL:url];
}

// Only the app's own pages open in the window. Other links go to the learner's browser.
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
	NSURL *url = action.request.URL;
	if ([url.absoluteString hasPrefix:self.home]) return decide(WKNavigationActionPolicyAllow);
	[self openOutside:url];
	decide(WKNavigationActionPolicyCancel);
}

- (WKWebView *)webView:(WKWebView *)view createWebViewWithConfiguration:(WKWebViewConfiguration *)configuration forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)features {
	[self openOutside:action.request.URL];
	return nil;
}

@end

// macOS gives copy, paste, undo and quit their keys through the menu.
static NSMenu *menu(void) {
	NSMenu *bar = [NSMenu new];
	NSMenu *app = [NSMenu new];
	[app addItemWithTitle:@"Hide Bloodletter" action:@selector(hide:) keyEquivalent:@"h"];
	[app addItemWithTitle:@"Quit Bloodletter" action:@selector(terminate:) keyEquivalent:@"q"];
	NSMenu *edit = [[NSMenu alloc] initWithTitle:@"Edit"];
	[edit addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
	[edit addItemWithTitle:@"Redo" action:@selector(redo:) keyEquivalent:@"Z"];
	[edit addItem:NSMenuItem.separatorItem];
	[edit addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
	[edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
	[edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
	[edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
	NSMenu *window = [[NSMenu alloc] initWithTitle:@"Window"];
	[window addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
	[window addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
	for (NSMenu *each in @[ app, edit, window ]) [bar addItemWithTitle:each.title action:nil keyEquivalent:@""].submenu = each;
	return bar;
}

// Shows `url` until the learner closes the window.
int bl_window_run(const char *url, size_t length) {
	@autoreleasepool {
		BLWindow *owner = [BLWindow new];
		owner.home = [[NSString alloc] initWithBytes:url length:length encoding:NSUTF8StringEncoding];
		if (owner.home == nil) return 2;
		NSApplication *app = NSApplication.sharedApplication;
		app.activationPolicy = NSApplicationActivationPolicyRegular;
		app.delegate = owner;
		app.mainMenu = menu();
		NSWindow *window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 1360, 860)
		                                               styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable
		                                                 backing:NSBackingStoreBuffered
		                                                   defer:NO];
		window.releasedWhenClosed = NO;
		window.title = @"Bloodletter";
		[window center];
		window.frameAutosaveName = @"main";
		// The app keeps everything itself, so the web view has nothing to store.
		WKWebViewConfiguration *configuration = [WKWebViewConfiguration new];
		configuration.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
		WKWebView *view = [[WKWebView alloc] initWithFrame:NSZeroRect configuration:configuration];
		view.navigationDelegate = owner;
		view.UIDelegate = owner;
		window.contentView = view;
		[view loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:owner.home]]];
		[window makeKeyAndOrderFront:nil];
		[app activateIgnoringOtherApps:YES];
		[app run];
	}
	return 0;
}
