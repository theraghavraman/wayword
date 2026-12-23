package com.theraghavraman.wayword;

import java.io.File;
import java.nio.file.Files;
import java.util.Random;

/** Tests Saves without a phone: a second program saves without pause and is killed at a random moment, again and again. */
public class SavesCheck {
    static String text(int n) {
        StringBuilder s = new StringBuilder("{\"n\":" + n + ",\"t\":\"");
        for (int i = 0; i < 40000 + n % 7 * 9000; i++) s.append("aé中ہ".charAt((i + n) % 4));
        return s.append("\",\"end\":").append(n).append('}').toString();
    }

    static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }

    public static void main(String[] args) throws Exception {
        File dir = new File(args[1]);
        Saves saves = new Saves(dir);
        if (args[0].equals("write")) {
            for (int n = Integer.parseInt(args[2]); ; n++) {
                if (!saves.write("progress", text(n))) System.exit(3);
                System.out.println(n);
                System.out.flush();
            }
        }
        check(saves.read("progress") == null, "nothing saved yet");
        int next = 1, interrupted = 0, kills = Integer.parseInt(args[2]);
        Random random = new Random(7);
        for (int k = 0; k < kills; k++) {
            File log = new File(dir.getPath() + ".log");
            Process p = new ProcessBuilder(System.getProperty("java.home") + "/bin/java", "-Xmx64m", "-XX:TieredStopAtLevel=1", "-cp",
                System.getProperty("java.class.path"), SavesCheck.class.getName(), "write", dir.getPath(), "" + next).redirectOutput(log).start();
            while (log.length() == 0 && p.isAlive()) Thread.sleep(2);
            Thread.sleep(random.nextInt(60));
            p.destroyForcibly().waitFor();
            String said = new String(Files.readAllBytes(log.toPath()));
            String[] lines = said.substring(0, said.lastIndexOf('\n')).split("\n"); // a last line that was cut off does not count
            int told = Integer.parseInt(lines[lines.length - 1]);
            if (new File(dir, "progress.new").exists()) interrupted++;
            String got = saves.read("progress");
            int n = Integer.parseInt(got.substring(5, got.indexOf(',')));
            check(got.equals(text(n)), "save " + n + " is not whole");
            check(n >= told, "save " + told + " was confirmed but " + n + " was found");
            next = n + 1;
        }
        check(interrupted > 0, "no kill landed in the middle of a save, so this proved nothing");
        check(saves.write("lesson", "") && "".equals(saves.read("lesson")), "empty text");
        check(saves.remove("lesson") && saves.read("lesson") == null && saves.remove("lesson"), "removing");
        for (String bad : new String[]{"../x", "a/b", "", "A", null, "progress.new"}) check(!saves.write(bad, "x") && saves.read(bad) == null, "name " + bad);
        String before = saves.read("progress");
        File next2 = new File(dir, "progress.new");
        next2.delete();
        check(next2.mkdir(), "blocking the new file");
        check(!saves.write("progress", "y") && before.equals(saves.read("progress")), "a failed save must keep the old one");
        System.out.println("Killed " + kills + " times, " + interrupted + " of them in the middle of a save. Every save was whole and none was lost.");
    }
}
