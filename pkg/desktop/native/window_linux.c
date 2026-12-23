// The app's window on Linux: one WebKitGTK view. The libraries are opened when the program runs, so
// it builds without their headers and can say what is missing.
#include <dlfcn.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdio.h>
#include <string.h>

typedef void *Object;
typedef void (*Callback)(void);

static struct {
	int (*gtk_init_check)(int *, char ***);
	Object (*gtk_window_new)(int);
	void (*gtk_window_set_title)(Object, const char *);
	void (*gtk_window_set_default_size)(Object, int, int);
	void (*gtk_window_set_icon_name)(Object, const char *);
	void (*gtk_container_add)(Object, Object);
	void (*gtk_widget_show_all)(Object);
	void (*gtk_main)(void);
	void (*gtk_main_quit)(void);
	void (*g_set_prgname)(const char *);
	unsigned long (*g_signal_connect_data)(Object, const char *, Callback, void *, void *, int);
	int (*g_app_info_launch_default_for_uri)(const char *, void *, void *);
	Object (*webkit_web_context_new_ephemeral)(void);
	Object (*webkit_web_view_new_with_context)(Object);
	void (*webkit_web_view_load_uri)(Object, const char *);
	Object (*webkit_navigation_policy_decision_get_navigation_action)(Object);
	Object (*webkit_navigation_action_get_request)(Object);
	const char *(*webkit_uri_request_get_uri)(Object);
	void (*webkit_policy_decision_ignore)(Object);
} lib;

static char home_url[512];

// Only the app's own pages open in the window. Other links go to the learner's browser.
static int decide(Object view, Object decision, int kind, void *data) {
	(void)view, (void)data;
	if (kind > 1) return false; // a response, not a page to open
	const char *uri = lib.webkit_uri_request_get_uri(
		lib.webkit_navigation_action_get_request(lib.webkit_navigation_policy_decision_get_navigation_action(decision)));
	if (uri == NULL) return false;
	if (kind == 0 && strncmp(uri, home_url, strlen(home_url)) == 0) return false;
	if (strncmp(uri, "https://", 8) == 0) lib.g_app_info_launch_default_for_uri(uri, NULL, NULL);
	lib.webkit_policy_decision_ignore(decision);
	return true;
}

static void closed(Object window, void *data) {
	(void)window, (void)data;
	lib.gtk_main_quit();
}

static bool load(void) {
	void *gtk = dlopen("libgtk-3.so.0", RTLD_NOW | RTLD_GLOBAL);
	void *webkit = dlopen("libwebkit2gtk-4.1.so.0", RTLD_NOW | RTLD_GLOBAL);
	if (gtk == NULL || webkit == NULL) return false;
#define FIND(name) \
	if ((*(void **)&lib.name = dlsym(RTLD_DEFAULT, #name)) == NULL) return false
	FIND(gtk_init_check);
	FIND(gtk_window_new);
	FIND(gtk_window_set_title);
	FIND(gtk_window_set_default_size);
	FIND(gtk_window_set_icon_name);
	FIND(gtk_container_add);
	FIND(gtk_widget_show_all);
	FIND(gtk_main);
	FIND(gtk_main_quit);
	FIND(g_set_prgname);
	FIND(g_signal_connect_data);
	FIND(g_app_info_launch_default_for_uri);
	FIND(webkit_web_context_new_ephemeral);
	FIND(webkit_web_view_new_with_context);
	FIND(webkit_web_view_load_uri);
	FIND(webkit_navigation_policy_decision_get_navigation_action);
	FIND(webkit_navigation_action_get_request);
	FIND(webkit_uri_request_get_uri);
	FIND(webkit_policy_decision_ignore);
#undef FIND
	return true;
}

// Shows `url` until the learner closes the window. Gives 0 then, 1 when WebKitGTK is missing and 2
// when there is no screen to open a window on.
int bl_window_run(const char *url, size_t length) {
	if (length >= sizeof home_url) return 2;
	memcpy(home_url, url, length);
	home_url[length] = '\0';
	if (!load()) return 1;
	lib.g_set_prgname("bloodletter");
	if (!lib.gtk_init_check(NULL, NULL)) return 2;
	Object window = lib.gtk_window_new(0);
	// The app keeps everything itself, so the web view has nothing to store.
	Object view = lib.webkit_web_view_new_with_context(lib.webkit_web_context_new_ephemeral());
	lib.gtk_window_set_title(window, "Bloodletter");
	lib.gtk_window_set_icon_name(window, "bloodletter");
	lib.gtk_window_set_default_size(window, 1360, 860);
	lib.gtk_container_add(window, view);
	lib.g_signal_connect_data(view, "decide-policy", (Callback)decide, NULL, NULL, 0);
	lib.g_signal_connect_data(window, "destroy", (Callback)closed, NULL, NULL, 0);
	lib.webkit_web_view_load_uri(view, home_url);
	lib.gtk_widget_show_all(window);
	lib.gtk_main();
	return 0;
}
