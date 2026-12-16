"""Test-only GTK X11 source for an actual native file drag."""
import sys
from pathlib import Path
import gi
gi.require_version("Gtk", "3.0")
from gi.repository import Gtk, Gdk

target = Path(sys.argv[1]).resolve(strict=True)
if target.name != "upload.txt" or not target.parent.parent.name.startswith("owl-native-browser-"):
    raise SystemExit("Only the isolated synthetic fixture is allowed")
window = Gtk.Window(title="0xOwl fixture drag source")
window.set_default_size(220, 90)
window.move(20, 150)
window.set_keep_above(True)
source = Gtk.EventBox()
source.add(Gtk.Label(label="Drag synthetic upload.txt"))
window.add(source)
source.drag_source_set(Gdk.ModifierType.BUTTON1_MASK,
                       [Gtk.TargetEntry.new("text/uri-list", 0, 0)],
                       Gdk.DragAction.COPY)
def get_data(_widget, _context, data, _info, _time):
    print("GTK_DRAG_DATA", flush=True)
    data.set_uris([target.as_uri()])
source.connect("drag-data-get", get_data)
source.connect("drag-begin", lambda *_: print("GTK_DRAG_BEGIN", flush=True))
source.connect("drag-end", lambda *_: print("GTK_DRAG_END", flush=True))
def failed(_widget, _context, result):
    print("GTK_DRAG_FAILED", result.value_nick, flush=True)
    return False
source.connect("drag-failed", failed)
window.connect("destroy", Gtk.main_quit)
window.show_all()
print("GTK_READY", flush=True)
Gtk.main()
