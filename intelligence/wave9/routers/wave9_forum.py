"""Mount the same reviewed forum and moderation controls as the public website."""
from forum.routers.wave8_forum import router, topics, CHANNELS, THREADS, search
__all__ = ('router', 'topics', 'CHANNELS', 'THREADS', 'search')
