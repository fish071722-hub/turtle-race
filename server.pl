#!/usr/bin/perl
# Four Steps turtle race: small LAN server. Core Perl modules only, nothing to install.
# The game itself runs in the host page; this only serves files and passes messages.
use strict; use warnings;
use IO::Socket::INET; use IO::Select; use Time::HiRes qw(time); use File::Basename; use Cwd qw(abs_path);
use POSIX (); use Errno qw(EAGAIN EWOULDBLOCK EINTR);
$SIG{PIPE} = 'IGNORE'; $| = 1;
my $dir = dirname(abs_path($0));
my %file = ('/' => ['play.html','text/html'], '/host' => ['host.html','text/html'], '/core.js' => ['core.js','text/javascript'], '/qrcode.js' => ['qrcode.js','text/javascript'], '/demo' => ['demo.html','text/html'], '/practice' => ['practice.html','text/html'], '/world.js' => ['world.js','text/javascript'], '/three.min.js' => ['three.min.js','text/javascript']);
my $boot = int(time * 1000);
my ($state, $ver, $n, @msg, %seen) = ('null', 0, 0); my $seq = 'null';
my $NOOPEN = grep { $_ eq '--no-open' } @ARGV;
my ($port, $srv);
for my $p (grep(/^\d+$/, @ARGV), 8000 .. 8010) {
  $srv = IO::Socket::INET->new(LocalAddr => '0.0.0.0', LocalPort => $p, Proto => 'tcp', Listen => 128, ReuseAddr => 1) or next;
  $port = $p; last;
}
die "Could not open a port between 8000 and 8010.\n" unless $srv;
$srv->blocking(0);

sub ips {
  my @a;
  my $s = IO::Socket::INET->new(PeerAddr => '192.0.2.1', PeerPort => 9, Proto => 'udp');   # picks the main interface, sends nothing
  push @a, $s->sockhost if $s;
  for my $c ('/sbin/ifconfig', '/usr/sbin/ifconfig', '/sbin/ip addr', '/usr/bin/ip addr') {
    my ($bin) = split / /, $c; next unless -x $bin;
    push @a, `$c 2>/dev/null` =~ /inet (?:addr:)?(\d+\.\d+\.\d+\.\d+)/g; last;
  }
  my %u; return grep { !/^(127\.|169\.254\.|0\.)/ && !$u{$_}++ } @a;
}
sub now { int(time * 1000) }
sub slurp { my $f = shift; open(my $h, '<:raw', "$dir/$f") or return undef; local $/; <$h> }

my @ip = ips();
print "\n  Turtle race / 거북이 경주 / 海龟赛跑\n\n  Main screen : http://localhost:$port/host\n";
print "  Students    : http://$_:$port\n" for @ip;
print "\n  Keep this window open. Press Control+C to stop.\n  이 창을 닫으면 게임이 끝납니다.\n\n";
if (!$NOOPEN) { my $o = $^O eq 'darwin' ? '/usr/bin/open' : 'xdg-open'; if (!fork) { open STDERR, '>', '/dev/null'; exec $o, "http://localhost:$port/host" or POSIX::_exit(0) } }

my $rd = IO::Select->new($srv); my $wr = IO::Select->new; my %c;
sub drop { my $s = shift; $rd->remove($s); $wr->remove($s); delete $c{fileno $s}; close $s }
sub reply {
  my ($s, $code, $type, $body, $keep) = @_;
  my $o = $c{fileno $s};
  $o->{out} = "HTTP/1.1 $code\r\nContent-Type: $type" . ($type =~ /^(?:text|application)/ ? '; charset=utf-8' : '') . "\r\nContent-Length: " . length($body) . "\r\nCache-Control: " . ($keep ? 'public, max-age=604800' : 'no-store') . "\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n" . $body;
  $rd->remove($s); $wr->add($s);
}
sub handle {
  my ($s, $meth, $url, $body, $head) = @_;
  my ($path, $q) = split /\?/, $url, 2; my %q = map { /^(\w+)=([\w-]*)$/ ? ($1, $2) : () } split /&/, ($q // '');
  my $peer = $s->peerhost // ''; my $local = $peer =~ /^127\./ || $peer eq ($s->sockhost // '');
  # Anything passed on by a proxy or tunnel is not the main computer.
  my ($hh) = $head =~ /^host:[ \t]*\[?([^\s\]]*)/mi; $hh = lc($hh // ''); $hh =~ s/:\d+$//;
  $local = 0 if $head =~ /^(?:cf-|x-forwarded-|forwarded:|cdn-loop:)/mi || !($hh eq 'localhost' || $hh eq '127.0.0.1' || $hh eq ($s->sockhost // ''));
  my $J = 'application/json';
  if ($path eq '/state' && $meth eq 'GET') {
    $seen{$q{id}} = now() if ($q{id} // '') ne '' && (exists $seen{$q{id}} || keys %seen < 2000);
    my $same = defined $q{v} && $q{v} eq "$ver";
    return reply($s, '200 OK', $J, '{"now":' . now() . ",\"v\":$ver" . ($same ? '}' : ",\"s\":$state}"));
  }
  if ($path eq '/msg' && $meth eq 'POST') {
    $body =~ s/[^A-Za-z0-9%._~!*()-]//g; $body = substr($body, 0, 2000);
    push @msg, '{"n":' . ++$n . ',"t":' . now() . ",\"b\":\"$body\"}"; shift @msg if @msg > 4000;
    return reply($s, '200 OK', $J, '{"ok":1}');
  }
  if ($path eq '/info') { return reply($s, '200 OK', $J, "{\"port\":$port,\"boot\":$boot,\"local\":" . ($local ? 1 : 0) . ',"cloud":0,"ips":[' . join(',', map {"\"$_\""} ips()) . ']}') }
  if ($path eq '/seq' && $meth eq 'GET') { return reply($s, '200 OK', $J, $seq) }
  if ($path eq '/state' || $path eq '/msgs' || $path eq '/seq') {
    return reply($s, '403 Forbidden', $J, '{"error":"main computer only"}') unless $local;
    if ($path eq '/seq') { $seq = $body eq '' ? 'null' : $body; return reply($s, '200 OK', $J, '{"ok":1}') }
    if ($path eq '/state') { $state = $body eq '' ? 'null' : $body; $ver = now() <= $ver ? $ver + 1 : now(); return reply($s, '200 OK', $J, "{\"v\":$ver}") }
    my $a = ($q{after} // '') =~ /^(\d+)$/ ? $1 : 0; my $first = $n - @msg; my $i = $a > $first ? $a - $first : 0;
    my $t = now(); my @m = $i < @msg ? @msg[$i .. $#msg] : ();
    return reply($s, '200 OK', $J, "{\"now\":$t,\"boot\":$boot,\"v\":$ver,\"n\":$n,\"m\":[" . join(',', @m) . '],"seen":{' . join(',', map { "\"$_\":" . ($t - $seen{$_}) } keys %seen) . '}}');
  }
  if ($path eq '/host' && !$local) { return reply($s, '403 Forbidden', 'text/plain', "Main computer only / 메인 컴퓨터에서만 열 수 있습니다 / 只能在主电脑上打开") }
  if ($meth eq 'GET' && $path =~ m{^/art/([a-z0-9_]+)\.(webp|mp3)$}) {   # pictures and sound
    my $b = slurp("art/$1.$2"); return reply($s, '200 OK', $2 eq 'mp3' ? 'audio/mpeg' : 'image/webp', $b, 1) if defined $b;
  }
  if ($meth eq 'GET' && $file{$path}) { my $b = slurp($file{$path}[0]); return reply($s, '200 OK', $file{$path}[1], $b, $path eq '/three.min.js') if defined $b }
  reply($s, '404 Not Found', 'text/plain', 'Not found');
}
while (1) {
  my ($r, $w) = IO::Select->select($rd, $wr, undef, 5);
  for my $s (@{ $r || [] }) {
    if ($s == $srv) { while (my $k = $srv->accept) { $k->blocking(0); $c{fileno $k} = { in => '', out => '', at => time }; $rd->add($k) } next }
    my $o = $c{fileno $s} or next; my $g = sysread($s, my $b, 65536);
    if (!defined $g) { drop($s) unless $! == EAGAIN || $! == EWOULDBLOCK || $! == EINTR; next }
    if (!$g) { drop($s); next }
    $o->{in} .= $b; if (length $o->{in} > 1_000_000) { drop($s); next }
    my $e = index($o->{in}, "\r\n\r\n"); next if $e < 0;
    my $h = substr($o->{in}, 0, $e); my ($len) = $h =~ /^content-length:\s*(\d+)/mi; $len //= 0;
    next if length($o->{in}) < $e + 4 + $len;
    my ($m, $u) = $h =~ m{^(\S+) (\S+)}; if (!$u) { drop($s); next }
    handle($s, $m, $u, substr($o->{in}, $e + 4, $len), $h);
  }
  for my $s (@{ $w || [] }) {
    my $o = $c{fileno $s} or next; my $g = syswrite($s, $o->{out});
    if (!defined $g) { drop($s) unless $! == EAGAIN || $! == EWOULDBLOCK || $! == EINTR; next }
    substr($o->{out}, 0, $g) = ''; if ($o->{out} eq '') { shutdown($s, 1); drop($s) }
  }
  my $t = time; for my $s ($rd->handles, $wr->handles) { next if $s == $srv; my $o = $c{fileno $s}; drop($s) if $o && $t - $o->{at} > 30 }
}
