This page has the commands and settings for programs of your own. You enter the commands in a terminal, which is a window for typing commands. They need Blood on your computer. The page "Editors" says where to get it.

## Running a program

`blood run trip.blood` compiles the file `trip.blood` and starts it. Enter it in the folder that contains the file: `cd` with the name of a folder takes you there. Arguments for the program come after `--`:

```
blood run trip.blood -- 250
```

An argument that contains a space needs quotation marks around it.

When the program ends, it leaves an exit status, a number that other programs can read:

- 0: `main` returned nothing, or returned 0.
- 1: `main` failed, or returned 1. Blood prints a failure to standard error.
- 101: the program stopped because of a mistake in it, such as reading past the end of a list.
- Any other number: `main` returned it.

## Making a package

`blood new trip` makes the folder `trip`, which is a package with a small program in it. Enter these commands in that folder:

- `blood check` looks for errors without starting anything.
- `blood test` runs the tests.
- `blood run` starts the program.
- `blood build` makes a finished program, the file `trip`. It starts without Blood. On Linux and macOS, enter `./trip 250` to start it with an argument.

The manifest, `package.blood`, names the function in which the program starts: `entry: "trip.main"`. Any name works, but `main` is usual.

Each code file in a package begins with a `namespace` line, usually `namespace trip`. Only a single file that you start with `blood run trip.blood` needs none.

Blood finds all code files in the folder, whatever they are called. A finished program leaves out the files for tests: `tests.blood`, names that end in `_tests.blood` or `_spec.blood`, and files in a folder called `tests`.

## Several packages

If two programs need the same code, move it to a package of its own, a library. Your packages are then side by side in a workspace. These commands make one:

```
blood new travel --workspace
cd travel
blood new fuel --lib
blood new trip
```

`cd travel` goes into the new folder. List both packages in its file `workspace.blood`:

```
Workspace {
    members: ["fuel", "trip"]
}
```

`trip` can use `fuel` once its manifest has `deps: [Dep { name: "fuel" }]`. Otherwise the compiler reports `undeclared_dep`. Enter `blood run` in the folder `trip`, because `fuel` has nothing to start.

Code in `trip` then calls `fuel.litres`. If `trip` also has a namespace `trip.fuel`, `fuel.litres` means the function in that one, so give one of the two another name.

A program can't be a library at the same time. If another package lists your program in its `deps`, Blood rejects the services that the program's `main` needs, with the error `service_wiring`. Move the code that both use to a library.

If namespaces in different files of a library share a function, it can't be `priv`. There is no word for "only this package", so other packages can use that function too.

## Packages by others

Blood has packages of its own, such as `csv` for tables and `md` for Markdown. `blood guide packages` lists them, and `blood pkg search markdown` finds the ones about Markdown. `blood pkg add csv` adds `Dep { name: "csv", source: .Blood }` to the manifest and downloads the package, in the version that belongs to your Blood.

Anyone can publish a package in a Git repository, a place on the web where code is kept. For a package on GitHub, name the owner, the repository and the version:

```
blood pkg add github:owner/maps@v1.0.0
```

In the manifest, its source is then `.Git`, with the address and the version. A package of your own, in the same workspace, needs no `source`.

The file `package.lock` records exactly what was downloaded. Keep it with your code, so that everyone who compiles the program gets the same packages.

## Capabilities

Without `caps` in the manifest, `main` gets the real layer of every service it needs. With `caps`, the package can get only those in the list:

- `.Stdio`: printing and reading what someone types.
- `.Env`: arguments and environment variables.
- `.Fs`: files.
- `.Net`: the network.
- `.Clock`: the time.
- `.Random`: random numbers.
- `.Process`: starting other programs.

There are a few more, for special purposes.

If a library in your workspace has `caps`, list the same ones in its `Dep`. A package that you download gets none unless you allow them there. If it needs some, `blood pkg add` changes nothing at first and shows an entry that allows them, such as this one:

```
Dep {
    name: "log"
    source: .Blood
    caps: [.Clock, .Env, .Fs, .Stdio]
}
```

You allow all of them or you can't use the package. If you agree, add the entry to `deps` and enter `blood pkg lock`. Some packages use others that need capabilities too. For those, Blood also shows the entries for `grants`, a list beside `deps`, or in `workspace.blood` if there is one.

Blood can't check code in C, another programming language. A package that uses some also needs `allow_ffi: true` in its `Dep`.
