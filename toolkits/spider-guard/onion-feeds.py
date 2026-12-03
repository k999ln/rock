"""Read the configured RSS/Atom feeds. Emit bounded text, never follow entry links."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html.parser import HTMLParser
import json
import re
import subprocess
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET


# The forum publishes Onion-Location on its RSS response. The other hosts are
# disclosed at onion.torproject.org, proton.me/tor and onion.debian.org.
FEEDS = (
    ("Tor Project", "http://pzhdfe7jraknpj2qgu5cz2u3i4deuyfwmonvzu5i3nyw4t4bmg7o5pad.onion/feed.xml",
     "https://blog.torproject.org/"),
    ("Tor Project Forum", "https://v236xhqtyullodhf26szyjepvkbv6iitrhjgrqj4avaoukebkk6n6syd.onion/latest.rss",
     "https://forum.torproject.org/"),
    ("Proton", "https://protonmailrmez3lotccipshtkleegetolb73fuirgj7r4o4vfu7ozyd.onion/blog/feed.xml",
     "https://proton.me/blog"),
    ("Planet Debian", "http://3cbzkrvakrpetjjppdwzbzqrlkmzatjs7jbyazap5gwutj32gcltjpqd.onion/rss20.xml",
     "https://planet.debian.org/"),
    ("PaperQA releases", "https://github.com/Future-House/paper-qa/releases.atom",
     "https://github.com/Future-House/paper-qa/releases"),
    ("Check Point Research", "https://research.checkpoint.com/feed/", "https://research.checkpoint.com/"),
)


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.hidden += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.hidden = max(0, self.hidden - 1)

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def plain(value):
    parser = PlainText()
    parser.feed(value)
    return " ".join(" ".join(parser.parts).split())


def excerpt(value):
    # Preserve relevant passages even when the agent is mentioned near the end.
    terms = r"\b(?:agents?|assistants?|bots?|chatbots?|LLMs?|autonomous|agentic|automates?|artificial intelligence)\b|エージェント|自動"
    pieces = [value[:550]]
    for match in re.finditer(terms, value, re.I):
        context = value[max(0, match.start() - 110):match.end() + 160]
        if context not in " ".join(pieces):
            pieces.append(context)
        if sum(map(len, pieces)) > 1800:
            break
    return " … ".join(pieces)[:2100]


def entries(data):
    if re.search(br"<!\s*(?:DOCTYPE|ENTITY)", data, re.I):
        raise ValueError("unsupported XML")
    root = ET.fromstring(data)
    for element in root.iter():
        element.tag = element.tag.rsplit("}", 1)[-1]
    if root.tag not in ("rss", "feed", "RDF"):
        raise ValueError("not a feed")
    for item in root.iter():
        if item.tag not in ("item", "entry"):
            continue
        title = plain(item.findtext("title", ""))[:300]
        link = item.findtext("link", "") or next(
            (el.get("href", "") for el in item.findall("link") if el.get("rel", "alternate") == "alternate"), "")
        body = " ".join(item.findtext(tag, "") for tag in ("description", "summary", "content", "encoded"))
        summary = excerpt(plain(body))
        identity = item.findtext("guid") or item.findtext("id") or link or title
        if title and identity:
            yield dict(key=sha256(identity.encode()).hexdigest(), title=title, excerpt=summary,
                       link=link, published=(item.findtext("published") or item.findtext("pubDate") or item.findtext("date") or "")[:80])


def read_feed(feed):
    name, url, reference = feed
    onion = urlsplit(url).hostname.endswith(".onion")
    connection = ["--noproxy", "", "--proxy", "socks5h://127.0.0.1:9050"] if onion else []
    origin = "onion-publication" if onion else "public-publication"
    try:
        result = subprocess.run([
            "curl", "--disable", "--silent", "--show-error", "--fail", *connection,
            "--proto", "=http,https" if onion else "=https",
            "--max-time", "50", "--max-filesize", "4194304", "--write-out", "\n%{http_code}", url,
        ], capture_output=True, timeout=55, check=True)
        data, status = result.stdout.rsplit(b"\n", 1)
        if status != b"200":
            raise ValueError("unexpected response")
        return dict(name=name, reference=reference, origin=origin, ok=True, items=list(entries(data)))
    except (OSError, subprocess.SubprocessError, ValueError, ET.ParseError) as error:
        return dict(name=name, reference=reference, ok=False, error=type(error).__name__, items=[])


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=len(FEEDS)) as pool:
        print(json.dumps(list(pool.map(read_feed, FEEDS))))
