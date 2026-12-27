package kr.random.youtube;

import java.util.*;
import java.util.regex.*;

/** 선호에 따른 주제 고르기와 검색 결과에서 영상 번호 뽑기. */
final class Picker {
    /** 주제 이름, 처음 우선순위, 검색어들. 숫자가 클수록 자주 나온다. */
    static final String[][] TOPICS = {
        {"지리", "5", "세계 지리,화산 지형,섬 마을,특이한 국경,사막 지형,빙하,강과 하천 지형,고지도,세계의 기후,도시의 역사"},
        {"해외여행", "5", "일본 소도시 여행,히로시마 여행,후쿠오카 걷기,타이베이 걷기,뉴욕 걷기,세계 기차 여행,배 여행,세계 오지 여행"},
        {"컴퓨터와 인공지능", "4", "인공지능 원리,컴퓨터의 역사,로봇 기술,3D 프린터 작품,직접 만든 앱"},
        {"역사와 문화", "3", "역사 다큐멘터리,성씨 본관 이야기,사주 이야기,고고학 발굴,언어의 역사"},
        {"자동차", "3", "자동차 리뷰,자동차 원리,옛날 자동차"},
        {"생선과 바다", "3", "생선 손질,수산시장,심해 생물,제철 생선"},
        {"노래", "3", "라이브 무대,한국 발라드,옛날 노래,버스킹"},
        {"경제", "2", "기업 가치 평가,경제 역사,산업 이야기"},
        {"과학", "2", "과학 실험,우주 다큐멘터리,지진 원리,수학 이야기"},
        {"게임", "2", "지오게서,오픈월드 게임,마인크래프트 건축"},
        {"그 밖에", "2", "요리,목공,건축,공장 제조 과정,동물 다큐멘터리,스포츠 명장면,코미디,발명품,미술,복원 수리"},
    };

    /** 우선순위에 비례해 주제 번호를 고른다. */
    static int topic(double[] w, Random r) {
        double sum = 0;
        for (double x : w) sum += x;
        double t = r.nextDouble() * sum;
        for (int i = 0; i < w.length; i++) if ((t -= w[i]) < 0) return i;
        return w.length - 1;
    }

    /** 금방 넘긴 주제는 낮추고 오래 본 주제는 올린다. 처음 값의 0.2배에서 4배 사이로만 움직인다. */
    static double learn(double now, double base, long seconds) {
        double x = seconds < 40 ? now * 0.8 : seconds >= 180 ? now * 1.2 : now;
        return Math.max(base * 0.2, Math.min(base * 4, x));
    }

    private static final Pattern VIDEO = Pattern.compile("\"video(?:WithContext)?Renderer\":\\{\"videoId\":\"([A-Za-z0-9_-]{11})\"");

    static double base(int topic) { return Double.parseDouble(TOPICS[topic][1]); }

    static String word(int topic, Random r) {
        String[] w = TOPICS[topic][2].split(",");
        return w[r.nextInt(w.length)];
    }

    static List<String> ids(String html) {
        Set<String> out = new LinkedHashSet<>();
        Matcher m = VIDEO.matcher(html);
        while (m.find()) out.add(m.group(1));
        return new ArrayList<>(out);
    }

    /** 이미 본 영상은 빼고 하나를 고른다. 남은 것이 없으면 null. */
    static String pick(List<String> ids, Collection<String> seen, Random r) {
        List<String> left = new ArrayList<>(ids);
        left.removeAll(seen);
        return left.isEmpty() ? null : left.get(r.nextInt(left.size()));
    }

    static boolean isAd(String host, String path) {
        if (host == null) return false;
        for (String h : new String[]{"doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com"})
            if (host.equals(h) || host.endsWith("." + h)) return true;
        return host.endsWith("youtube.com") && path != null && (path.startsWith("/pagead/") || path.startsWith("/api/stats/ads"));
    }

    static String inject(String html, String script) {
        Matcher m = Pattern.compile("<head[^>]*>", Pattern.CASE_INSENSITIVE).matcher(html);
        String tag = "<script>" + script + "</script>";
        return m.find() ? html.substring(0, m.end()) + tag + html.substring(m.end()) : tag + html;
    }
}
